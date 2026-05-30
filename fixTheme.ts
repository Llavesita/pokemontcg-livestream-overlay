import * as fs from 'fs';
const text = fs.readFileSync('src/pages/DisplayPage.tsx', 'utf8');
const fixed = text
  .replace(/ : theme === "team-rocket"/g, ' : gameState.theme === "team-rocket"')
  .replace(/ \{theme === "team-rocket"/g, ' {gameState.theme === "team-rocket"');
fs.writeFileSync('src/pages/DisplayPage.tsx', fixed);
