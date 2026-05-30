import { PokemonCard, EnergyType, Attack, Ability } from '../types';

interface TCGCard {
  id: string;
  name: string;
  supertype: string;
  subtypes?: string[];
  hp?: string;
  number?: string;
  set?: {
    id?: string;
    ptcgoCode?: string;
  };
  types?: string[];
  attacks?: {
    name: string;
    cost: string[];
    damage: string;
    text: string;
  }[];
  abilities?: {
    name: string;
    text: string;
    type: string;
  }[];
  images: {
    small: string;
    large: string;
  };
}

export async function fetchPokemonCardByName(name: string, ptcgoCode?: string, number?: string, retryCount = 0, originalPtcgoCode?: string): Promise<PokemonCard | null> {
  const origPtcgoCode = originalPtcgoCode || ptcgoCode;
  
  try {
    let query = `name:"${name}"`;
    if (number) {
       let safeName = name.replace(/ (ex|V|VMAX|VSTAR|GX)$/i, '').trim();
       // Sometimes names have hyphens or special characters that mess up search, 
       // but keep spaces and quotes. Escape internal quotes if any:
       safeName = safeName.replace(/"/g, '\\"');
       
       if (ptcgoCode) {
         query = `name:"${safeName}" set.ptcgoCode:"${ptcgoCode}" (number:${number} OR number:0${number} OR number:00${number})`;
       } else {
         query = `name:"${safeName}" (number:${number} OR number:0${number} OR number:00${number})`;
       }
    }
    
    // We use a general search first, prioritizing the exact set list if possible
    let res;
    try {
      res = await fetch(`https://api.pokemontcg.io/v2/cards?q=${encodeURIComponent(query)}&orderBy=-set.releaseDate`);
    } catch (networkError) {
      if (retryCount < 2) {
         await new Promise(r => setTimeout(r, 1000));
         return fetchPokemonCardByName(name, ptcgoCode, number, retryCount + 1, origPtcgoCode);
      }
      throw networkError;
    }
    
    if (!res.ok && res.status === 429) {
      if (retryCount < 3) {
         await new Promise(r => setTimeout(r, 2000));
         return fetchPokemonCardByName(name, ptcgoCode, number, retryCount + 1, origPtcgoCode);
      }
    }
    
    if (!res.ok) {
        console.warn("PokemonTCG API error:", res.status);
        return null; // Don't crash, just return null so it uses a dummy card
    }

    const data = await res.json();
    
    if (data.data && data.data.length > 0) {
      // Pick first result
      const c = data.data[0];
      
      let translatedName = c.name;
      let translatedAttacks = (c.attacks || []).map((atk: any) => ({
        name: atk.name,
        cost: atk.cost as EnergyType[],
        damage: atk.damage || ""
      }));
      let translatedAbility = c.abilities && c.abilities.length > 0 ? {
        name: c.abilities[0].name,
        type: (c.abilities[0].type.includes('VSTAR') ? 'VSTAR Power' : c.abilities[0].type.includes('ex') ? 'ex' : 'Ability') as Ability['type'],
        description: c.abilities[0].text
      } : undefined;
      
      let translatedImageUrl = c.images.large;
      let fallbackImageUrl = c.images.large;
      
      const targetPtcgoCode = origPtcgoCode || (c.set && c.set.ptcgoCode);
      const targetNumber = number || c.number;
      
      if (targetPtcgoCode && targetNumber) {
         const numMatch = String(targetNumber).match(/(\d+)/);
         if (numMatch) {
            const numPad = numMatch[1].padStart(3, '0');
            // Try Limitless R2 Image with exact codes
            translatedImageUrl = `https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/${targetPtcgoCode}/${targetPtcgoCode}_${numPad}_R_EN.png`;
         }
      }

      // Attempt to get spanish translation from tcgdex
      try {
         if (c.id) {
            // First try direct ID matching since PokemonTCG and TCGDex IDs usually match (e.g., sv6-64)
            let tcgdexRes = await fetch(`https://api.tcgdex.net/v2/es/cards/${c.id}`);
            let tcgdexData = tcgdexRes.ok ? await tcgdexRes.json() : null;

            if (!tcgdexData && c.name) {
                // Fallback: Search TCGdex in EN to find the matching ID, then fetch ES
                const searchRes = await fetch(`https://api.tcgdex.net/v2/en/cards?name=${encodeURIComponent(c.name)}`);
                if (searchRes.ok) {
                   const searchData = await searchRes.json();
                   
                   // Extract set prefix (e.g., 'sv6' -> 'sv', 'swsh8' -> 'swsh')
                   const ptcgSetPrefix = c.set && c.set.id ? c.set.id.replace(/[0-9.-]/g, '').toLowerCase() : '';

                   let tcgdexMatch = searchData.find((sd: any) => {
                      if (!sd.id) return false;
                      // Exact ID match is best
                      if (sd.id === c.id) return true;
                      
                      const dexPrefix = sd.id.split('-')[0].replace(/[0-9.-]/g, '').toLowerCase();
                      const matchNumber = sd.localId === c.number || 
                                         parseInt(sd.localId, 10) === parseInt(c.number || "0", 10) || 
                                         (c.number && sd.localId && sd.localId.includes(c.number));
                      
                      return matchNumber && dexPrefix === ptcgSetPrefix;
                   });
                   
                   // If still no strict match, fallback to the first card with the exact same name
                   // so we at least get the correct translation for the same pokemon attacks/abilities.
                   if (!tcgdexMatch && searchData.length > 0) {
                      tcgdexMatch = searchData.find((sd: any) => sd.name === c.name) || searchData[0];
                   }
                   
                   if (tcgdexMatch && tcgdexMatch.id) {
                      tcgdexRes = await fetch(`https://api.tcgdex.net/v2/es/cards/${tcgdexMatch.id}`);
                      if (tcgdexRes.ok) {
                          tcgdexData = await tcgdexRes.json();
                      }
                   }
                }
            }

            if (tcgdexData) {
               if (tcgdexData.name) translatedName = tcgdexData.name;
               
               if (tcgdexData.attacks) {
                 translatedAttacks = tcgdexData.attacks.map((atk: any, idx: number) => ({
                    name: atk.name,
                    cost: translatedAttacks[idx]?.cost || ["Colorless"], 
                    damage: atk.damage || translatedAttacks[idx]?.damage || ""
                 }));
               }
               if (tcgdexData.abilities && tcgdexData.abilities.length > 0) {
                  translatedAbility = {
                     name: tcgdexData.abilities[0].name,
                     type: tcgdexData.abilities[0].type || (translatedAbility ? translatedAbility.type : 'Ability'),
                     description: tcgdexData.abilities[0].effect || ''
                  };
               }
            }
         }
      } catch (e) {
         console.warn("Could not fetch spanish translations, falling back to English", e);
      }
      
      return {
        id: c.id + Date.now().toString(),
        name: translatedName,
        supertype: c.supertype,
        subtypes: c.subtypes,
        hp: parseInt(c.hp || "0"),
        imageUrl: translatedImageUrl, 
        fallbackImageUrl: fallbackImageUrl,
        attacks: translatedAttacks,
        ability: translatedAbility
      };
    }
    
    // Fallback if search failed
    // Let's check TCGdex directly if we have origPtcgoCode and number!
    if (origPtcgoCode && number) {
        try {
           const tcgdexRes = await fetch(`https://api.tcgdex.net/v2/es/cards?name=${encodeURIComponent(name)}`);
           if (tcgdexRes.ok) {
              const searchData = await tcgdexRes.json();
              const ptcgSetPrefix = origPtcgoCode.replace(/[0-9.-]/g, '').toLowerCase();
              const tcgdexMatch = searchData.find((sd: any) => {
                 if (!sd.id) return false;
                 const dexPrefix = sd.id.split('-')[0].replace(/[0-9.-]/g, '').toLowerCase();
                 const matchNumber = sd.localId === number || 
                                    parseInt(sd.localId, 10) === parseInt(number, 10) || 
                                    (number && sd.localId && sd.localId.includes(number));
                 return matchNumber && dexPrefix === ptcgSetPrefix;
              });

              if (tcgdexMatch && tcgdexMatch.id) {
                 const fullRes = await fetch(`https://api.tcgdex.net/v2/es/cards/${tcgdexMatch.id}`);
                 if (fullRes.ok) {
                    const c = await fullRes.json();
                    const numMatch = String(number).match(/(\d+)/);
                    const numPad = numMatch ? numMatch[1].padStart(3, '0') : number;
                    const translatedImageUrl = `https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/${origPtcgoCode}/${origPtcgoCode}_${numPad}_R_EN.png`;
                    
                    return {
                       id: c.id + Date.now().toString(),
                       name: c.name,
                       supertype: c.category === 'Pokémon' ? 'Pokémon' : c.category,
                       subtypes: c.subtypes,
                       hp: parseInt(c.hp || "0"),
                       imageUrl: translatedImageUrl, 
                       fallbackImageUrl: translatedImageUrl, // tcgdex image is often missing
                       attacks: (c.attacks || []).map((atk: any) => ({
                           name: atk.name,
                           cost: atk.cost || ["Colorless"],
                           damage: atk.damage || ""
                       })),
                       ability: c.abilities && c.abilities.length > 0 ? {
                           name: c.abilities[0].name,
                           type: c.abilities[0].type || 'Ability',
                           description: c.abilities[0].effect || ''
                       } : undefined
                    };
                 }
              }
           }
        } catch(e) {
           console.error("TCGdex fallback error:", e);
        }
    }

    if (ptcgoCode) {
       return fetchPokemonCardByName(name, undefined, number, 0, origPtcgoCode); // Try again without ptcgoCode
    }
    if (number) {
       return fetchPokemonCardByName(name, undefined, undefined, 0, origPtcgoCode); // Try again without number constraints
    }
    return null;
  } catch (error) {
    console.error("Error fetching card:", error);
    return null;
  }
}

export async function parseDecklist(decklist: string): Promise<{
    pokemon: {count: number, name: string, set?: string, number?: string, supertype: string}[];
}> {
    const lines = decklist.split('\n');
    const cards = [];
    let currentCategory = '';
    
    const lineRegex = /^(\d+)\s+(.+?)\s+([A-Z0-9-]{2,6})\s+(\d+.*)$/i;

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.toLowerCase().startsWith('pokémon:') || trimmed.toLowerCase().startsWith('pokemon:')) {
            currentCategory = 'Pokémon';
            continue;
        } else if (trimmed.toLowerCase().startsWith('trainer:')) {
            currentCategory = 'Trainer';
            continue;
        } else if (trimmed.toLowerCase().startsWith('energy:')) {
            currentCategory = 'Energy';
            continue;
        }
        
        if (trimmed !== '' && currentCategory) {
            const match = trimmed.match(lineRegex);
            if (match) {
                const count = parseInt(match[1]);
                let name = match[2].replace(/\*/g, '').trim();
                const set = match[3];
                const number = match[4].replace(/[^0-9]/g, ''); // Extract just the digits for safer searching
                cards.push({ count, name, set, number, supertype: currentCategory });
            }
        }
    }
    
    return { pokemon: cards };
}
