const fs = require('fs');
const path = require('path');
function search(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            search(fullPath);
        } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js') || fullPath.endsWith('.html')) {
            const content = fs.readFileSync(fullPath, 'utf8').toLowerCase();
            if (content.includes('inbox') || content.includes('scrolls')) {
                console.log('FOUND IN: ' + fullPath);
                const lines = content.split('\n');
                for (let i = 0; i < lines.length; i++) {
                    if (lines[i].includes('inbox') || lines[i].includes('scrolls')) {
                        console.log('Line ' + (i+1) + ': ' + lines[i].trim());
                    }
                }
            }
        }
    }
}
search('./src');
