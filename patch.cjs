const fs = require('fs');
const file = 'src/components/CameraUpload.jsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  "import { extractTags } from '../utils/textParser';",
  "import { extractTags } from '../utils/textParser';\nimport CentralManager from '../utils/CentralManager';"
);

content = content.replace(
  "const savedData = await res.json();\r\n      if (onComplete) onComplete(savedData);",
  "const savedData = await res.json();\n      if (hashtags && hashtags.length > 0) {\n        await CentralManager.registerHashtags(hashtags, savedData.id || savedData._id);\n      }\n      if (onComplete) onComplete(savedData);"
);

// Fallback for LF
content = content.replace(
  "const savedData = await res.json();\n      if (onComplete) onComplete(savedData);",
  "const savedData = await res.json();\n      if (hashtags && hashtags.length > 0) {\n        await CentralManager.registerHashtags(hashtags, savedData.id || savedData._id);\n      }\n      if (onComplete) onComplete(savedData);"
);

fs.writeFileSync(file, content);
console.log('Patched CameraUpload');