const https = require('https');
const API_KEY = 'rnd_SF4aHpzTwePzcC6SrXnxtNmuyi5F';

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    https.get({
      hostname: 'api.render.com',
      path: path,
      headers: { 'Authorization': `Bearer ${API_KEY}`, 'Accept': 'application/json' }
    }, (res) => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => resolve(JSON.parse(body)));
    }).on('error', reject);
  });
}

async function checkDeploys(serviceId, serviceName) {
  console.log(`\nChecking deploys for ${serviceName} (${serviceId})...`);
  const deploys = await makeRequest(`/v1/services/${serviceId}/deploys?limit=3`);
  if (Array.isArray(deploys)) {
    deploys.forEach(d => {
      console.log(`  Deploy ID: ${d.deploy.id}, Status: ${d.deploy.status}, Created: ${d.deploy.createdAt}`);
    });
  } else {
    console.log(deploys);
  }
}

async function run() {
  await checkDeploys('srv-d9fqa0hkh4rs73cvtd9g', 'seenly-go-engine');
  await checkDeploys('srv-d7fjqpho3t8c73aevkng', 'alok-backend');
}
run();
