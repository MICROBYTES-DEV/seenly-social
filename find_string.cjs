const fs = require('fs');
const path = require('path');

function searchFilesInDirectory(dir, filter, ext) {
    if (!fs.existsSync(dir)) {
        console.log(`Directory ${dir} does not exist`);
        return;
    }

    const files = fs.readdirSync(dir);
    for (const file of files) {
        const filename = path.join(dir, file);
        const stat = fs.lstatSync(filename);

        if (stat.isDirectory()) {
            if (file !== 'node_modules' && file !== '.git' && file !== 'dist') {
                searchFilesInDirectory(filename, filter, ext);
            }
        } else if (filename.endsWith(ext) || ext === 'all') {
            try {
                const content = fs.readFileSync(filename, 'utf-8');
                if (content.toLowerCase().includes(filter.toLowerCase())) {
                    console.log(`Found in: ${filename}`);
                }
            } catch (e) {
                // Ignore read errors
            }
        }
    }
}

searchFilesInDirectory('src', 'thread', '.jsx');
searchFilesInDirectory('go-server', 'thread', '.go');
