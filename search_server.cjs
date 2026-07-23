const fs = require('fs');
const path = require('path');

function search(dir, patterns) {
    fs.readdirSync(dir).forEach(file => {
        const fp = path.join(dir, file);
        if (fs.statSync(fp).isDirectory()) {
            if (file !== 'node_modules') search(fp, patterns);
        } else if (fp.endsWith('.js')) {
            const content = fs.readFileSync(fp, 'utf8');
            patterns.forEach(p => {
                if (content.includes(p)) {
                    console.log(`Found ${p} in ${fp}`);
                }
            });
        }
    });
}

search('C:/Users/vipno/.gemini/antigravity/scratch/dencewance/server', ['go-engine', 'dencewance-go', '8081']);
