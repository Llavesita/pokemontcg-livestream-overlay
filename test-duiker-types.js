import fetch from "node-fetch";
async function run() {
   const types = ["grass", "fire", "water", "electric", "psychic", "fighting", "dark", "steel", "fairy", "dragon", "normal"];
   for (const t of types) {
      const u = `https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/${t}.svg`;
      const res = await fetch(u);
      console.log(t, res.status);
   }
}
run();
