const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'PixelPerfectSocialApp.jsx');
const tempProfilePath = path.join(__dirname, 'src', 'components', 'temp_profile_section.txt');

let profileCode = fs.readFileSync(tempProfilePath, 'utf16le');
let appCode = fs.readFileSync(file, 'utf8');

const startMarker = "{/* Profile Tab */}";
const startIndex = appCode.indexOf(startMarker);
if (startIndex === -1) {
    console.error("Could not find {/* Profile Tab */} in PixelPerfectSocialApp");
    process.exit(1);
}

const endIndex = appCode.indexOf("</main>", startIndex);
if (endIndex === -1) {
    console.error("Could not find </main> after Profile Tab");
    process.exit(1);
}

// Full block to replace includes </main> because temp_profile_section.txt has it
const fullBlockToReplace = appCode.substring(startIndex, endIndex + "</main>".length);

appCode = appCode.replace(fullBlockToReplace, profileCode);

// Optional: remove the ProfileDashboard import since it's no longer used
appCode = appCode.replace(/import ProfileDashboard from '\.\/ProfileDashboard';\r?\n/, "");

fs.writeFileSync(file, appCode, 'utf8');
console.log("Successfully restored Profile UI in PixelPerfectSocialApp.jsx");
