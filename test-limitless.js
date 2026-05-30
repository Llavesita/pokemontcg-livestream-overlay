import fetch from "node-fetch";

async function run() {
   const urls = [
      "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/symbols/grass.svg",
      "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/symbols/G.svg",
      "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/symbols/G.png",
      "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/img/symbols/grass.svg",
      "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/img/symbols/grass.png",
      "https://s3.limitlesstcg.com/symbols/G.svg",
      "https://s3.limitlesstcg.com/symbols/G.png",
      "https://assets.tcgdex.net/en/swsh/swsh1/logo", // seeing what tcgdex has for symbols?
      "https://assets.pokemon.com/assets/cms2/img/cards/symbols/type_colorless.png"
   ];
   for (const u of urls) {
      const res = await fetch(u);
      console.log(u, res.status);
   }
}
run();
