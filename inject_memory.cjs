const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'PixelPerfectSocialApp.jsx');
let content = fs.readFileSync(file, 'utf8');

// 1. Add import
if (!content.includes('useAlgorithmMemory')) {
    content = content.replace(
        "import ReelsViewer from './ReelsViewer';",
        "import { useAlgorithmMemory } from '../hooks/useAlgorithmMemory';\nimport ReelsViewer from './ReelsViewer';"
    );
}

// 2. Initialize hook inside component
if (!content.includes('const { recordInteraction, rankFeed, getMemory } = useAlgorithmMemory();')) {
    content = content.replace(
        "export default function PixelPerfectSocialApp({ viewMode = 'desktop', setViewMode }) {\n  const handleLogout",
        "export default function PixelPerfectSocialApp({ viewMode = 'desktop', setViewMode }) {\n  const { recordInteraction, rankFeed, getMemory } = useAlgorithmMemory();\n  const handleLogout"
    );
}

// 3. Modify setFeed
// Replace `setFeed(newsData.data);` with `setFeed(rankFeed(newsData.data, adminId));`
content = content.replace(
    "setFeed(newsData.data);",
    "setFeed(rankFeed(newsData.data, adminId));"
);

content = content.replace(
    "setFeed(data.data);",
    "setFeed(rankFeed(data.data, adminId));"
);

// Modify reels setup
// Replace `setAllReelsFull(Array.isArray(reelsPromiseResult.data) ? reelsPromiseResult.data : []);`
// Wait, we need to find how reels are set. Let's look for setAllReelsFull.
// We can just use a regex for setFeed to be safe.

fs.writeFileSync(file, content, 'utf8');
console.log("Injected useAlgorithmMemory into PixelPerfectSocialApp.jsx");
