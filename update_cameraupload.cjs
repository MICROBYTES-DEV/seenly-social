const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'CameraUpload.jsx');
let content = fs.readFileSync(file, 'utf8');

if (!content.includes("import { extractTags } from '../utils/textParser';")) {
    content = content.replace(
        "import { buildCreatorIdentity } from '../utils/creatorIdentity';",
        "import { buildCreatorIdentity } from '../utils/creatorIdentity';\nimport { extractTags } from '../utils/textParser';"
    );
}

if (!content.includes('const { hashtags } = extractTags(caption);')) {
    content = content.replace(
        "const payload = isDestReel",
        "const { hashtags } = extractTags(caption);\n      const payload = isDestReel"
    );
    
    // Add tags to payload
    content = content.replace(
        "...creatorIdentity\n          }",
        "...creatorIdentity,\n            tags: hashtags\n          }"
    );
    content = content.replace(
        "...creatorIdentity\n          };",
        "...creatorIdentity,\n            tags: hashtags\n          };"
    );
}

fs.writeFileSync(file, content, 'utf8');
console.log("Updated CameraUpload.jsx to wire hashtags to DB.");
