const fs = require('fs');
let text = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
text = text.replace(/ \|\| savedAdminId === import\.meta\.env\.VITE_SUPERADMIN_ID/g, '');
text = text.replace(/ \|\| adminId === import\.meta\.env\.VITE_SUPERADMIN_ID/g, '');
fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', text);
console.log('Reverted ENV variable check');
