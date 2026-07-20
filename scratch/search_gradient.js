const fs = require('fs');
const content = fs.readFileSync('src/components/ReelsViewer.jsx', 'utf-8');
const lines = content.split('\n');
lines.forEach((line, i) => {
    if (line.toLowerCase().match(/gradient|rgba|blur/)) {
        console.log(`${i+1}: ${line.trim()}`);
    }
});
