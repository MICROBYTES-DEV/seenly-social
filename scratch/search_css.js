import fs from 'fs';
const content = fs.readFileSync('src/components/ReelsViewer.css', 'utf-8');
const lines = content.split('\n');
lines.forEach((line, i) => {
    if (line.toLowerCase().match(/background|shadow|blur/)) {
        console.log(`${i+1}: ${line.trim()}`);
    }
});
