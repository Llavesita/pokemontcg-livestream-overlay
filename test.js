import fetch from "node-fetch";

async function run() {
   const c = {name: "Dreepy", number: "128", set: {id: "sv6"}};
   const searchRes = await fetch(`https://api.tcgdex.net/v2/es/cards?name=${encodeURIComponent(c.name)}`);
   const searchData = await searchRes.json();
   
   const ptcgSetPrefix = c.set.id.replace(/[0-9.-]/g, '').toLowerCase();

   const tcgdexMatch = searchData.find((sd) => {
      if (!sd.id) return false;
      const dexPrefix = sd.id.split('-')[0].replace(/[0-9.-]/g, '').toLowerCase();
      
      const matchNumber = sd.localId === c.number || 
                         parseInt(sd.localId, 10) === parseInt(c.number, 10) || 
                         (c.number && sd.localId && sd.localId.includes(c.number));
      
      return matchNumber && dexPrefix === ptcgSetPrefix;
   });
   console.log(tcgdexMatch);
}

run();
