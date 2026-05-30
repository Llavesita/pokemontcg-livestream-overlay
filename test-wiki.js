import fetch from "node-fetch";
import https from "https";

async function run() {
   const urls = [
      "https://upload.wikimedia.org/wikipedia/commons/4/43/Pok%C3%A9mon_Grass_Type_Icon.svg",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Pok%C3%A9mon_Water_Type_Icon.svg/240px-Pok%C3%A9mon_Water_Type_Icon.svg.png",
      "https://raw.githubusercontent.com/the-moby/moby-pokemon/master/images/energy/grass.png",
      "https://raw.githubusercontent.com/malte-j/pokemon-tcg-icons/master/svg/grass.svg"
   ];
   for (const u of urls) {
      try {
         const res = await fetch(u);
         console.log(u, res.status);
      } catch (e) {
         console.log(u, e.message);
      }
   }
}
run();
