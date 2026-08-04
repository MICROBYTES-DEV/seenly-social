const fs = require('fs');
const path = require('path');

const SIGNATURE = `/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

`;

function processDirectory(dirPath) {
  const items = fs.readdirSync(dirPath);
  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.js') || fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (!content.includes('@project Seenly Social')) {
        fs.writeFileSync(fullPath, SIGNATURE + content);
        console.log('Signed:', fullPath);
      }
    }
  }
}

processDirectory(path.join(__dirname, '../src'));
console.log('Signature application complete.');
