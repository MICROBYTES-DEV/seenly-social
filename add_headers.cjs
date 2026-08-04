const fs = require('fs');
const path = require('path');

const header = `/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */\n\n`;

const files = [
    path.join(__dirname, 'src', 'main.jsx'),
    path.join(__dirname, 'src', 'App.jsx'),
    path.join(__dirname, 'src', 'components', 'PixelPerfectSocialApp.jsx')
];

files.forEach(file => {
    if (fs.existsSync(file)) {
        let content = fs.readFileSync(file, 'utf8');
        if (!content.includes('@project Seenly Social')) {
            fs.writeFileSync(file, header + content, 'utf8');
            console.log(`Added header to ${file}`);
        } else {
            console.log(`Header already in ${file}`);
        }
    } else {
        console.log(`File not found: ${file}`);
    }
});
