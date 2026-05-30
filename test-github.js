import fetch from "node-fetch";

async function run() {
   const res = await fetch("https://api.github.com/search/code?q=grass.png+pokemon+energy+in:path", {
      headers: { "User-Agent": "node-fetch" }
   });
   const data = await res.json();
   for (const item of data.items || []) {
      console.log(item.html_url);
   }
}
run();
