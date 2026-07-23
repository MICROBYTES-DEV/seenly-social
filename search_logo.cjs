const fs = require('fs');
const path = require('path');

function search(dir, patterns) {
    fs.readdirSync(dir).forEach(file => {
        const fp = path.join(dir, file);
        if (fs.statSync(fp).isDirectory()) {
            if (file !== 'node_modules') search(fp, patterns);
        } else if (fp.endsWith('.jsx')) {
            const content = fs.readFileSync(fp, 'utf8');
            const lines = content.split('\n');
            lines.forEach((line, i) => {
                patterns.forEach(p => {
                    if (line.toLowerCase().includes(p.toLowerCase())) {
                        console.log(`Found "${p}" in ${fp}:${i+1} -> ${line.trim()}`);
                    }
                });
            });
        }
    });
}

search('C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src', ['<img', 'logo', '.img']);
