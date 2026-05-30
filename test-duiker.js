import fetch from "node-fetch";
async function run() {
   const urls = [
      "https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/grass.svg",
      "https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/fire.svg"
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
