import fetch from "node-fetch";

async function run() {
   const res = await fetch("https://limitlesstcg.com/cards/TWM/128");
   const text = await res.text();
   const regex = /<img[^>]+src="([^">]+)"/g;
   let match;
   while ((match = regex.exec(text)) !== null) {
      console.log(match[1]);
   }
}
run();
