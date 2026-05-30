import fetch from "node-fetch";

async function run() {
   const res = await fetch("https://limitlesstcg.com/cards/TWM/128");
   const text = await res.text();
   console.log(text.substring(text.indexOf("attack-cost"), text.indexOf("attack-cost") + 1000));
}
run();
