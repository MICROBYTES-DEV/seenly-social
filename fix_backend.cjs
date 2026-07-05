const fs = require('fs');
let text = fs.readFileSync('server/src/index.js', 'utf8');
text = text.replace(
  /const isDeveloperOverride = req\.headers\['x-developer-secret'\] === 'DENCEWANCE_DEV_2026';/g,
  `const isDeveloperOverride = req.headers['x-developer-secret'] === process.env.DEVELOPER_SECRET;`
);
text = text.replace(
  /const isSecretValid = secret === process\.env\.DEVELOPER_SECRET \|\| secret === 'DENCEWANCE_DEV_2026';/g,
  `const isSecretValid = secret === process.env.DEVELOPER_SECRET;`
);
fs.writeFileSync('server/src/index.js', text);
console.log('Fixed backend secret');
