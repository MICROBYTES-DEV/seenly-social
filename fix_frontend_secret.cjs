const fs = require('fs');

const files = [
  'src/components/DeveloperControlPanel.jsx',
  'src/components/PixelPerfectSocialApp.jsx',
  'src/components/ProfileDashboard.jsx'
];

files.forEach(file => {
  let text = fs.readFileSync(file, 'utf8');
  // Replace the hardcoded secret strings with the env var
  text = text.replace(/'SEEN\.LY_DEV_2026'/g, "import.meta.env.VITE_DEVELOPER_SECRET");
  fs.writeFileSync(file, text);
});
console.log('Fixed frontend secrets');
