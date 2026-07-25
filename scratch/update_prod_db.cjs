async function updateProd() {
  const baseUrl = 'https://alok-backend-qyll.onrender.com';
  try {
    console.log('1. Attempting login to production API...');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'vipno1official@gmail.com',
        password: 'admin123'
      })
    });
    const loginData = await loginRes.json();
    console.log('Login response:', loginRes.status, loginData);
    if (!loginRes.ok) {
      console.log('Trying with admin@dencewance.com...');
      const l2 = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@dencewance.com',
          password: 'admin123'
        })
      });
      console.log('Login 2 response:', l2.status, await l2.json());
    }
  } catch (e) {
    console.error('Error:', e);
  }
}
updateProd();
