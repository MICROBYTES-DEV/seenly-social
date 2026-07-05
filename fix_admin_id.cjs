const fs = require('fs');
let text = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

// 1. Initial State for activeTab
text = text.replace(
  /const role = localStorage\.getItem\('userRole'\);\s*if \(role === 'superadmin' \|\| role === 'developer'\) \{/g,
  `const role = localStorage.getItem('userRole');
      const savedAdminId = localStorage.getItem('adminId');
      if (role === 'superadmin' || role === 'developer' || savedAdminId === import.meta.env.VITE_SUPERADMIN_ID) {`
);

// 2. Developer Control Panel render condition
text = text.replace(
  /\{activeTab === 'developer' && \(adminData\?\.role === 'superadmin' \|\| adminData\?\.role === 'developer'\) && \(/g,
  `{activeTab === 'developer' && (adminData?.role === 'superadmin' || adminData?.role === 'developer' || adminId === import.meta.env.VITE_SUPERADMIN_ID) && (`
);

// 3. Admin developer dashboard route button condition
text = text.replace(
  /\{token && adminId && \(adminData\?\.role === 'superadmin' \|\| adminData\?\.role === 'developer'\) && \(/g,
  `{token && adminId && (adminData?.role === 'superadmin' || adminData?.role === 'developer' || adminId === import.meta.env.VITE_SUPERADMIN_ID) && (`
);

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', text);
console.log('Fixed superadmin ID logic');
