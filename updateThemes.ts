import * as fs from 'fs';

const teamRocketStyles: Record<string, string> = {
  // PlayerPanel.tsx
  "'from-[#1c0022] to-[#0f0015]'": "'from-[#4a0008] to-[#120000]'",
  "'from-[#0a2e5c] to-[#041226]'": "'from-[#0a2e5c] to-[#041226]'", // default

  "'opacity-20'": "'opacity-30'", // tr uses 30 like default for stars
  "'opacity-30'": "'opacity-30'",

  "'#ff0080'": "'#ff0000'", // red
  "'white'": "'white'",

  "'border-[#00ffcc]/30 shadow-[0_0_20px_rgba(0,255,204,0.3)]'": "'border-[#ff0000]/40 shadow-[0_0_25px_rgba(255,0,0,0.5)]'",
  "'border-white/20 shadow-[0_0_30px_rgba(255,255,255,0.1)]'": "'border-white/20 shadow-[0_0_30px_rgba(255,255,255,0.1)]'",

  "'bg-[#00ffcc]/30'": "'bg-[#ff0000]/40'",
  "'bg-white/20'": "'bg-white/20'",

  "'border-[#00ffcc]/30 bg-[#0f0015]'": "'border-[#ff0000]/40 bg-[#120000]'",
  "'border-white/20 bg-[#061833]'": "'border-white/20 bg-[#061833]'",

  "'bg-gradient-to-b from-[#1a0033] to-[#2c0044] border-[#00ffcc]'": "'bg-gradient-to-b from-[#1a1a1a] to-[#0d0d0d] border-[#ff0000]'",
  "'bg-gradient-to-b from-[#0a2e5c] to-[#061833] border-blue-400'": "'bg-gradient-to-b from-[#0a2e5c] to-[#061833] border-blue-400'",

  "'bg-[#2c0044] border-[#ff0080]'": "'bg-[#1f1f1f] border-[#ff0000]'",
  "'bg-[#052659] border-[#1e5296]'": "'bg-[#052659] border-[#1e5296]'",

  "'bg-[#ff0080] border-[#cc0066] shadow-[0_0_10px_#ff0080]'": "'bg-[#ff0000] border-[#990000] shadow-[0_0_15px_#ff0000]'",
  "'bg-gradient-to-b from-[#8ebae8] to-[#518bcf] border-[#3b72b0]'": "'bg-gradient-to-b from-[#8ebae8] to-[#518bcf] border-[#3b72b0]'",

  "'text-[#00ffcc] text-shadow-[0_0_5px_#00ffcc]'": "'text-white text-shadow-[0_0_5px_#ff0000]'",
  "''": "''", // default empty

  "'text-[#00ffcc] text-shadow-[0_0_10px_#00ffcc]'": "'text-white text-shadow-[0_0_10px_#ff0000]'",
  "'text-white'": "'text-white'",

  "'text-[#ff0080] text-shadow-[0_0_15px_#ff0080]'": "'text-[#ff0000] text-shadow-[0_0_15px_#ff0000]'",

  "'border-[#ff0080]/50'": "'border-[#ff0000]/50'",
  "'border-blue-700/50'": "'border-blue-700/50'",

  "'bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(0,255,204,1)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(255,0,0,1)_360deg)]'",
  "'bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(161,196,253,1)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(161,196,253,1)_360deg)]'",

  "'bg-[#150022] ring-[#ff0080]'": "'bg-[#121212] ring-[#ff0000]'",
  "'bg-[#02133b] ring-[#488be3]'": "'bg-[#02133b] ring-[#488be3]'",

  "'bg-[#ff0080]'": "'bg-[#ff0000]'",
  "'bg-[#488be3]'": "'bg-[#488be3]'",

  "'border-[#ff0080]'": "'border-[#ff0000]'",
  "'border-white'": "'border-white'",

  "'border-[#ff0080]/30'": "'border-[#ff0000]/30'",

  "'bg-[#1a0033]/80'": "'bg-[#0a0a0a]/90'",
  "'bg-[#0c2350]/80'": "'bg-[#0c2350]/80'",

  "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,128,0.4)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,0,0.4)_360deg)]'",
  "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.4)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.4)_360deg)]'",

  "'bg-[#1a0033] ring-[#ff0080]'": "'bg-[#111111] ring-[#ff0000]'",
  "'bg-[#0c2350] ring-purple-500'": "'bg-[#0c2350] ring-purple-500'",

  "'text-[#ff0080] bg-gradient-to-r from-transparent via-[#ff0080]/30 to-transparent'": "'text-[#ff0000] bg-gradient-to-r from-transparent via-[#ff0000]/30 to-transparent'",
  "'text-purple-300 bg-gradient-to-r from-transparent via-[#883fb1]/50 to-transparent'": "'text-purple-300 bg-gradient-to-r from-transparent via-[#883fb1]/50 to-transparent'",

  "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(0,255,204,0.8)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(255,0,0,0.8)_360deg)]'",
  "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.8)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(168,85,247,0.8)_360deg)]'",

  "'bg-[#150022] ring-[#00ffcc]'": "'bg-[#1a1a1a] ring-[#ff0000]'",
  "'bg-[#1a0f3b] ring-purple-600'": "'bg-[#1a0f3b] ring-purple-600'",

  "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(161,196,253,0.8)_360deg)]'": "'bg-[conic-gradient(from_0deg,transparent_0_240deg,rgba(161,196,253,0.8)_360deg)]'",

  "'bg-[#051e4a] ring-[#2b5ba3]'": "'bg-[#051e4a] ring-[#2b5ba3]'",

  // DisplayPage.tsx specific
  '"bg-gradient-to-b from-[#1a0033] to-[#2c0044] shadow-[0_5px_15px_rgba(255,0,128,0.5)] border-[#ff0080]/80"': '"bg-gradient-to-b from-[#1c1c1c] to-[#000000] shadow-[0_5px_15px_rgba(255,0,0,0.5)] border-[#ff0000]/80"',
  '"bg-gradient-to-b from-[#114b94] to-[#042861] shadow-[0_5px_15px_rgba(0,0,0,0.5)] border-[#3885e3]/80"': '"bg-gradient-to-b from-[#114b94] to-[#042861] shadow-[0_5px_15px_rgba(0,0,0,0.5)] border-[#3885e3]/80"',

  '"filter drop-shadow-[0_0_5px_#00ffcc]"': '"filter drop-shadow-[0_0_5px_#ff0000]"',
  '""': '""',

  '"#00ffcc"': '"#ff0000"',
  '"white"': '"white"',

  '"#ff0080"': '"#ff0000"',
  '"#02102e"': '"#02102e"',

  '"bg-transparent"': '"bg-transparent"',
  '"bg-gray-900/20"': '"bg-gray-900/20"',

  '"font-mono"': '"font-sans"',
  
  '"bg-[#1a0033]/90 border-[#ff0080] shadow-[0_0_20px_#ff0080]"': '"bg-black/90 border-[#ff0000] shadow-[0_0_20px_#ff0000]"',
  '"bg-[#0c2350]/90 border-[#3885e3]"': '"bg-[#0c2350]/90 border-[#3885e3]"',

  '"from-[#1a0033]/90"': '"from-black/90"',
  '"from-black/80"': '"from-black/80"',

  '"textShadow-[0_0_10px_#00ffcc] text-[#00ffcc]"': '"textShadow-[0_0_10px_#ff0000] text-white"',
  
  '"bg-[#1a0033]/90 text-[#00ffcc] border-[#ff0080] shadow-[0_0_20px_#ff0080]"': '"bg-[#141414]/90 text-[#ff0000] border-[#ff0000] shadow-[0_0_20px_#ff0000]"',
  '"bg-[#0c2350] text-white border-blue-400"': '"bg-[#0c2350] text-white border-blue-400"',

  '"bg-[#ff0080]"': '"bg-[#ff0000]"',
  '"bg-blue-400"': '"bg-blue-400"',

  '"text-[#ff0080]"': '"text-[#ff0000]"'
};

function processFile(filename) {
  let content = fs.readFileSync(filename, 'utf8');
  
  // Replace: theme === 'retro-neon' ? A : B
  // With: theme === 'retro-neon' ? A : theme === 'team-rocket' ? C : B
  const regex = /theme === ['"]retro-neon['"] \? ([^:]+) : (.*)/g;
  
  let newContent = content.split('\n').map(line => {
    let newLine = line;
    let match;
    // We execute regex on the line repeatedly if there are multiple matches? Actually we can just do a while loop per line if we want, but simple match is enough if there's one per line.
    
    // Sometimes they span multiple lines, wait.
    // If they span multiple lines, regex won't match line by line.
    return line;
  }).join('\n');

  // Let's do a global replace
  newContent = content.replace(/theme === (['"])retro-neon\1 \? (\s*['"][^\n]*?['"]\s*) : (\s*['"][^\n]*?['"]\s*)/g, (match, quote, a, b) => {
    const aTrim = a.trim();
    const bTrim = b.trim();
    const tr = teamRocketStyles[aTrim];
    if (tr !== undefined) {
      return `theme === ${quote}retro-neon${quote} ? ${a} : theme === ${quote}team-rocket${quote} ? ${tr} : ${b}`;
    }
    return match;
  });

  fs.writeFileSync(filename, newContent);
}

processFile('src/components/PlayerPanel.tsx');
processFile('src/pages/DisplayPage.tsx');
