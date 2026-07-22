const fs = require('fs');
let text = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
text = text.replace(/localStorage\.removeItem\('adminId'\);\s*localStorage\.removeItem\('userName'\);/g, "localStorage.removeItem('adminId');\n                    localStorage.removeItem('userRole');\n                    localStorage.removeItem('userName');");
fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', text);
console.log('Fixed Log Out button.');
