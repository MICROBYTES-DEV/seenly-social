const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Create the Custom SVG Component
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
    {/* Outer Eye Shape - The Vision */}
    <path d="M2 12s4-7.5 10-7.5 10 7.5 10 7.5-4 7.5-10 7.5-10-7.5-10-7.5Z" />
    {/* Inner 'S' Shape - The Core/Pupil */}
    <path d="M14 9.5c-1-1-3-1-4 0-1.5 1.5.5 2.5 2 3.5s3.5 2 2 3.5c-1 1-3 1-4 0" />
    {/* Tiny play triangle accent to emphasize it's for 'Clips/Video' */}
    <polygon points="10 12 11.5 13 10 14 10 12" fill="currentColor" stroke="none" />
  </svg>
);
`;

// Insert the component before "const PixelPerfectSocialApp"
const componentRegex = /const PixelPerfectSocialApp = \(\) => \{/;
if (jsxContent.match(componentRegex)) {
    if (!jsxContent.includes('const SeenlyClipsIcon')) {
        jsxContent = jsxContent.replace(componentRegex, customIconComponent + '\nconst PixelPerfectSocialApp = () => {');
    }
}

// 2. Replace Clapperboard with SeenlyClipsIcon in the Clips button
const clapperboardRegex = /<Clapperboard size=\{24\} strokeWidth=\{activeTab === 'stories' \? 3 : 2\.2\} \/>/g;
const newCustomClips = `<SeenlyClipsIcon size={25} strokeWidth={activeTab === 'stories' ? 3 : 2.2} />`;
if (jsxContent.match(clapperboardRegex)) {
    jsxContent = jsxContent.replace(clapperboardRegex, newCustomClips);
    console.log("Replaced Clapperboard with custom SeenlyClipsIcon (Eye + S)!");
} else {
    // Fallback if regex missed something
    console.log("Could not find Clapperboard regex, attempting looser replace...");
    jsxContent = jsxContent.replace(/<Clapperboard[^>]+>/g, newCustomClips);
}

fs.writeFileSync(jsxFile, jsxContent);
console.log("Custom Clips Icon injected!");
