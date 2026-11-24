const fs = require('fs');

const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const oldClipsSpan = `<span className="text-[17px] ml-1">Clips</span>`;
const newClipsSpan = `<span className="text-[23px] ml-1 mt-0.5" style={{ fontFamily: "'Dancing Script', cursive", fontWeight: 700, letterSpacing: '0.5px' }}>Clips</span>`;

if (jsxContent.includes(oldClipsSpan)) {
    jsxContent = jsxContent.replace(oldClipsSpan, newClipsSpan);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Updated Clips text to Seenly Social font!");
} else {
    console.log("Could not find Clips span.");
}
