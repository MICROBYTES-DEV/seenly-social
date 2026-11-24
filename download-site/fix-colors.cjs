const fs = require('fs');
const path = require('path');

function replaceColors(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace text colors that are white or light gray
    content = content.replace(/color:\s*['"]white['"]/g, "color: 'var(--text-light)'");
    content = content.replace(/color:\s*['"]#f8fafc['"]/g, "color: 'var(--text-light)'");
    content = content.replace(/color:\s*['"]#e2e8f0['"]/g, "color: 'var(--text-light)'");
    content = content.replace(/color:\s*['"]#cbd5e1['"]/g, "color: 'var(--text-muted)'");
    
    // Replace hardcoded dark backgrounds in Home.jsx that conflict with light theme
    content = content.replace(/background:\s*['"]rgba\(15,\s*23,\s*42,\s*0\.4\)['"]/g, "background: 'rgba(255, 255, 255, 0.4)'");
    content = content.replace(/background:\s*['"]rgba\(0,0,0,0\.2\)['"]/g, "background: 'rgba(255, 255, 255, 0.5)'");
    content = content.replace(/background:\s*['"]rgba\(255,255,255,0\.02\)['"]/g, "background: 'rgba(255,255,255,0.6)'");
    
    // For DevUpload Login panel which should still look okay, but let's just make sure text isn't white
    
    fs.writeFileSync(filePath, content);
    console.log('Fixed', filePath);
}

replaceColors(path.join(__dirname, 'src', 'pages', 'Home.jsx'));
replaceColors(path.join(__dirname, 'src', 'pages', 'DevUpload.jsx'));
