const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// The current string is: clipPath: 'polygon(0% 0%, 100% 0%, 100% 42%, 72% 42%, 72% 100%, 0% 100%)'
const oldClipPathRegex = /clipPath:\s*'polygon\(0% 0%, 100% 0%, 100% 42%, 72% 42%, 72% 100%, 0% 100%\)'/g;
const newClipPath = `clipPath: 'polygon(0% 0%, 100% 0%, 100% 30%, 68% 30%, 68% 100%, 0% 100%)'`;

if (jsxContent.match(oldClipPathRegex)) {
    jsxContent = jsxContent.replace(oldClipPathRegex, newClipPath);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Updated advanced clip-path mask to cut higher and deeper!");
} else {
    console.log("Could not find the old clip-path exactly. Let's do a fallback replacement.");
    // Fallback: replace any clip-path polygon inside that block
    const fallbackRegex = /clipPath:\s*'polygon\([^)]+\)'/g;
    if (jsxContent.match(fallbackRegex)) {
        jsxContent = jsxContent.replace(fallbackRegex, newClipPath);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Updated clip-path mask using fallback regex!");
    } else {
        console.log("Failed to find clipPath string.");
    }
}
