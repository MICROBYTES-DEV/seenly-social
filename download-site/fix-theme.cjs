const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'index.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace Root Vars
css = css.replace(/--primary-color:\s*#[a-fA-F0-9]+;/, '--primary-color: #ec4899;');
css = css.replace(/--primary-hover:\s*#[a-fA-F0-9]+;/, '--primary-hover: #d946ef;');
css = css.replace(/--accent-color:\s*#[a-fA-F0-9]+;/, '--accent-color: #8b5cf6;');
css = css.replace(/--text-light:\s*#[a-fA-F0-9]+;/, '--text-light: #f8fafc;');
css = css.replace(/--text-muted:\s*#[a-fA-F0-9]+;/, '--text-muted: #e2e8f0;');

// Update Gradient
css = css.replace(/background:\s*linear-gradient\(-45deg,[^)]+\);/, 'background: linear-gradient(-45deg, #ec4899, #3b82f6, #10b981, #8b5cf6);');

// Remove Gold Glow
css = css.replace(/rgba\(255,\s*215,\s*0,\s*0\.[0-9]+\)/g, 'rgba(236, 72, 153, 0.25)'); // pink glow
css = css.replace(/rgba\(255,\s*215,\s*0,\s*0\.2\)/g, 'rgba(236, 72, 153, 0.2)');

fs.writeFileSync(cssPath, css);
console.log('CSS theme updated to Pink/Blue/Green/Purple!');
