const fs = require('fs');
const path = require('path');

function search(dir, pattern) {
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const full = path.join(dir, file);
        if (fs.statSync(full).isDirectory()) {
            search(full, pattern);
        } else if (full.endsWith('.jsx')) {
            const data = fs.readFileSync(full, 'utf8');
            if (data.toLowerCase().includes(pattern.toLowerCase())) {
                console.log(full);
                const lines = data.split('\n');
                lines.forEach((l, i) => {
                    if (l.toLowerCase().includes(pattern.toLowerCase())) console.log(`  ${i+1}: ${l.trim()}`);
                });
            }
        }
    });
}

search('C:/Users/vipno/.gemini/antigravity/scratch/dencewance/src', 'thread');
