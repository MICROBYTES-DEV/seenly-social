const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8');
if (!content.includes(' Shield ')) {
  content = content.replace('import { Play, ', 'import { Shield, Play, ');
}
fs.writeFileSync(file, content);