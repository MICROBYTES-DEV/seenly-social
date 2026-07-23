async function test() {
  const res = await fetch("https://seenly-go-engine.onrender.com/api/news");
  console.log("Status:", res.status);
}
test();
