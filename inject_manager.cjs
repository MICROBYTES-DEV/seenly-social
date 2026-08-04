const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'DeveloperControlPanel.jsx');
let content = fs.readFileSync(file, 'utf8');

if (!content.includes("import HashtagManager from './HashtagManager';")) {
    content = content.replace(
        "import AlgorithmTracker from './AlgorithmTracker';",
        "import AlgorithmTracker from './AlgorithmTracker';\nimport HashtagManager from './HashtagManager';"
    );
}

if (!content.includes('<HashtagManager />')) {
    content = content.replace(
        /<AlgorithmTracker \/>\s*<\/div>/,
        "<AlgorithmTracker />\n          <HashtagManager />\n        </div>"
    );
}

fs.writeFileSync(file, content, 'utf8');
console.log("Injected HashtagManager into DeveloperControlPanel.");
