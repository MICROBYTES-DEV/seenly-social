const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Find the start of the RIGHT SIDEBAR
const rightSidebarStart = jsxContent.indexOf('{/* RIGHT SIDEBAR');
if (rightSidebarStart !== -1) {
    // Find the end of the aside tag that belongs to the right sidebar
    const rightSidebarEndString = '              </aside>\n            )}';
    const rightSidebarEnd = jsxContent.indexOf(rightSidebarEndString, rightSidebarStart);
    
    if (rightSidebarEnd !== -1) {
        const fullMatch = jsxContent.substring(rightSidebarStart, rightSidebarEnd + rightSidebarEndString.length);
        jsxContent = jsxContent.replace(fullMatch, '');
        console.log("Deleted the Right Sidebar!");
    } else {
        console.log("Could not find end of right sidebar.");
    }
} else {
    console.log("Could not find start of right sidebar.");
}

fs.writeFileSync(jsxFile, jsxContent);
