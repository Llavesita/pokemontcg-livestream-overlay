import fetch from "node-fetch";

async function run() {
   const res = await fetch("https://limitlesstcg.com/cards/TWM/128");
   const text = await res.text();
   const idx = text.indexOf('class="attack-cost"');
   console.log(text.substring(idx - 100, idx + 1000));
}
run();
