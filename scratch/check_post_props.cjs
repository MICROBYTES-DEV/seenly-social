const API_URL = 'https://alok-backend-qyll.onrender.com';
async function test() {
  const res = await fetch(`${API_URL}/api/news?limit=2`);
  const data = await res.json();
  console.log('POST FULL OBJECT KEYS:', Object.keys(data.data[0]));
  console.log('POST 0:', JSON.stringify(data.data[0], null, 2));
  process.exit(0);
}
test();
