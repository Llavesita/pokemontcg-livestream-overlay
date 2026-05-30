import https from "https";
https.get("https://api.tcgdex.net/v2/en/sets", (res) => {
  let data = "";
  res.on("data", (chunk) => { data += chunk; });
  res.on("end", () => { console.log(data); });
});
