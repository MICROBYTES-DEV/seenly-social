const https = require('https');
const API_KEY = 'rnd_SF4aHpzTwePzcC6SrXnxtNmuyi5F';
const SERVICE_ID = 'srv-d7fjqpho3t8c73aevkng';

function makeRequest(path, method, body) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.render.com',
      path: path,
      method: method,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    }, (res) => {
      let b = '';
      res.on('data', d => b += d);
      res.on('end', () => {
        try { resolve(JSON.parse(b)); } catch(e) { resolve(b); }
      });
    }).on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  console.log('Fetching env vars...');
  const envVars = await makeRequest(`/v1/services/${SERVICE_ID}/env-vars`, 'GET');
  console.log(envVars);
  
  console.log('Setting NODE_VERSION to 22.11.0...');
  const updateResult = await makeRequest(`/v1/services/${SERVICE_ID}/env-vars`, 'PUT', [
    {
      envVar: {
        key: 'NODE_VERSION',
        value: '22.11.0'
      }
    }
  ]);
  console.log('Update result:', updateResult);
  
  console.log('Triggering deploy...');
  const deployResult = await makeRequest(`/v1/services/${SERVICE_ID}/deploys`, 'POST', { clearCache: 'clear' });
  console.log('Deploy result:', deployResult);
}
run();
