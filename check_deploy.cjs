const https = require("https");
const API_KEY = "rnd_SF4aHpzTwePzcC6SrXnxtNmuyi5F";
const serviceId = "srv-d9fqa0hkh4rs73cvtd9g";
const deployId = "dep-d9goimu1a83c73ajn770";
https.get({
  hostname: "api.render.com",
  path: `/v1/services/${serviceId}/deploys/${deployId}`,
  headers: { "Authorization": `Bearer ${API_KEY}`, "Accept": "application/json" }
}, (res) => {
  let b = "";
  res.on("data", d => b += d);
  res.on("end", () => console.log(JSON.stringify(JSON.parse(b), null, 2)));
});
