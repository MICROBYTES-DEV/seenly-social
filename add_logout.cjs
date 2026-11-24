const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(
  "export default function PixelPerfectSocialApp({ viewMode = 'desktop', setViewMode }) {",
  "export default function PixelPerfectSocialApp({ viewMode = 'desktop', setViewMode }) {\n  const handleLogout = () => { localStorage.removeItem('adminToken'); localStorage.removeItem('adminId'); localStorage.removeItem('userRole'); window.location.reload(); };\n"
);
fs.writeFileSync(file, content);
