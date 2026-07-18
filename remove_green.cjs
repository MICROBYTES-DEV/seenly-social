const fs = require('fs');
const content = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
const nContent = content.replace(/import GlossyGreenFlow from '.\/GlossyGreenFlow';\n?/g, '').replace(/<GlossyGreenFlow \/>\n?/g, '');
fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', nContent);
console.log('Removed GlossyGreenFlow');
