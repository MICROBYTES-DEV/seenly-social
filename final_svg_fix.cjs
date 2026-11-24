const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const customSvgCode = `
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
    {/* The Upper 'S' forming a perfect Eye */}
    <path d="M 12 11.5 C 16.5 11.5 21 8 21 8 C 21 8 16.5 4.5 12 4.5 C 7.5 4.5 3 8 3 8 C 3 8 7.5 11.5 12 11.5 Z" />
    
    {/* The pupil drawn inside the eye (bana huwa 1) */}
    <circle cx="12" cy="8" r="2" fill="currentColor" stroke="none" />
    
    {/* The bottom of the 'S' emerging from the eye (usi me se s nikla hai) */}
    <path d="M 12 11.5 C 12 18 21 15 21 20 C 21 23.5 16 24 12 24 C 7.5 24 4 21.5 4 19" />
  </svg>
);
`;

// Insert or replace the component definition
if (jsxContent.includes('const SeenlyClipsIcon =')) {
    jsxContent = jsxContent.replace(/const SeenlyClipsIcon = \(\{[^}]+\}\) => \([\s\S]*?<\/svg>\n\);/, customSvgCode.trim());
} else {
    jsxContent = jsxContent.replace(/export default function PixelPerfectSocialApp/, customSvgCode + '\nexport default function PixelPerfectSocialApp');
}

// Replace the bg crop with the SVG usage
const bgCropRegex = /<div\s+className=\{`w-\[24px\] h-\[24px\] shrink-0[^>]+>\s*<\/div>/g;
const newUsage = `<SeenlyClipsIcon size={24} strokeWidth={activeTab === 'stories' ? 3 : 2.2} />`;

if (jsxContent.match(bgCropRegex)) {
    jsxContent = jsxContent.replace(bgCropRegex, newUsage);
} else {
    // If bg crop wasn't found, maybe clapperboard is there
    const clapperboardRegex = /<Clapperboard size=\{24\} strokeWidth=\{activeTab === 'stories' \? 3 : 2\.2\} \/>/g;
    if (jsxContent.match(clapperboardRegex)) {
        jsxContent = jsxContent.replace(clapperboardRegex, newUsage);
    }
}

fs.writeFileSync(jsxFile, jsxContent);
console.log("Updated app with new accurate SeenlyClipsIcon!");
