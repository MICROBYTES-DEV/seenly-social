const fs = require("fs");
const path = require("path");

async function uploadTest() {
  const filePath = path.join(__dirname, "dummy.mp4");
  fs.writeFileSync(filePath, "dummy video content");
  
  const formData = new FormData();
  const file = new Blob([fs.readFileSync(filePath)], { type: "video/mp4" });
  formData.append("video", file, "dummy.mp4");
  
  try {
    console.log("Testing dencewance-go...");
    const res1 = await fetch("https://dencewance-go.onrender.com/api/upload", { method: "POST", body: formData });
    console.log("dencewance-go Status:", res1.status, await res1.text());
  } catch (err) { console.error(err); }

  try {
    console.log("Testing seenly-go-engine...");
    const res2 = await fetch("https://seenly-go-engine.onrender.com/api/upload", { method: "POST", body: formData });
    console.log("seenly-go-engine Status:", res2.status, await res2.text());
  } catch (err) { console.error(err); }
}
uploadTest();
