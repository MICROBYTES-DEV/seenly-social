import fs from 'fs';
['src/index.css', 'src/App.css'].forEach(file => {
    const lines = fs.readFileSync(file, 'utf-8').split('\n');
    lines.forEach((l, i) => {
        if (l.toLowerCase().includes('shadow')) console.log(file + ':' + (i+1) + ' ' + l.trim());
    })
})
