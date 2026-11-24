const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
code += '\n  );\n}\n';
fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
