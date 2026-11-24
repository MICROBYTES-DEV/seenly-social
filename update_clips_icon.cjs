const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const customIconComponent = `
const SeenlyClipsIcon = ({ size = 24, strokeWidth = 2, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={{ overflow: 'visible' }}
  >
    {/* The Upper 'S' part morphed into a beautiful Eye */}
    <path d="M 12 12 C 17 12 21 8.5 21 8.5 C 21 8.5 17 5 12 5 C 7 5 3 8.5 3 8.5 C 3 8.5 7 12 12 12 Z" />
    
    {/* The rest of the 'S' emerging from the Eye and sweeping down */}
    <path d="M 12 12 C 12 17.5 21 15 21 20 C 21 23.5 17 23.5 12 23.5 C 7 23.5 4 21.5 4 19" />
    
    {/* Play button acting as the pupil (reels/clips theme) */}
    <polygon points="10.5 6.5, 14.5 8.5, 10.5 10.5" fill="currentColor" stroke="none" />
  </svg>
);
`;

// Replace the old custom component definition with the new accurate one
const oldComponentRegex = /const SeenlyClipsIcon = \(\{[^}]+\}\) => \([\s\S]*?<\/svg>\n\);/;

if (jsxContent.match(oldComponentRegex)) {
    jsxContent = jsxContent.replace(oldComponentRegex, customIconComponent.trim());
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Updated SeenlyClipsIcon to match the 2 'S' Eye design!");
} else {
    console.log("Could not find the old SeenlyClipsIcon definition.");
}
