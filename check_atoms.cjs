require('dotenv').config();

async function checkAtoms() {
  const url = process.env.VITE_SUPABASE_URL + '/rest/v1/atoms?limit=1';
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  try {
    const res = await fetch(url, { headers: { 'apikey': key, 'Authorization': 'Bearer ' + key } });
    console.log(res.status, await res.text());
  } catch (err) {
    console.error(err);
  }
}
checkAtoms();
