const fs = require('fs');
let text = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8');
text = text.replace(
  /localStorage\.setItem\('userAvatar', data\.data\.profile\.avatar_url \|\| ''\);\s*\/\/ Flag to redirect admin users to the developer tab on load\s*localStorage\.setItem\('just_logged_in_admin', 'true'\);/g,
  `localStorage.setItem('userAvatar', data.data.profile.avatar_url || '');
          localStorage.setItem('userRole', data.data.profile.role || 'user');
          // Flag to redirect admin users to the developer tab on load
          localStorage.setItem('just_logged_in_admin', 'true');`
);
fs.writeFileSync('src/components/ProfileDashboard.jsx', text);
console.log('Fixed ProfileDashboard');
