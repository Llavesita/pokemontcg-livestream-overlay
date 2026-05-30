import * as fs from 'fs';
const text = fs.readFileSync('src/pages/DisplayPage.tsx', 'utf8');

// The lines 1-100 are where PrizeBox is
const lines = text.split('\n');
for (let i = 0; i < 90; i++) {
   lines[i] = lines[i].replace(/gameState\.theme === "team-rocket"/g, 'theme === "team-rocket"');
}
fs.writeFileSync('src/pages/DisplayPage.tsx', lines.join('\n'));
