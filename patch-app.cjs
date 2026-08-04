const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add import
if (!content.includes('CentralManager')) {
  content = content.replace(
    "import VerifiedBadge from './VerifiedBadge';",
    "import VerifiedBadge from './VerifiedBadge';\nimport CentralManager from '../utils/CentralManager';"
  );
}

// 2. Replace the old username checker logic
const oldCheckerStart = "usernameCheckTimerRef.current = setTimeout(async () => {";
const oldCheckerEnd = "}, 800);"; // We will replace the whole block by finding index

let newChecker = `usernameCheckTimerRef.current = setTimeout(async () => {
      try {
        const result = await CentralManager.checkUsernameAvailability(cleanVal, adminData?.id || adminData?._id);
        
        if (result.available) {
          setUsernameStatus({ checking: false, available: true, reason: '' });
        } else {
          setUsernameStatus({ checking: false, available: false, reason: result.reason || 'Username taken' });
        }
      } catch (err) {
        setUsernameStatus({ checking: false, available: null, reason: 'Error checking availability' });
      }
    }, 800);`;

// Regex replacement for the setTimeout block
const regex = /usernameCheckTimerRef\.current = setTimeout\(async \(\) => \{[\s\S]*?\}, 800\);/;
content = content.replace(regex, newChecker);

fs.writeFileSync(file, content);
console.log('Patched PixelPerfectSocialApp');
