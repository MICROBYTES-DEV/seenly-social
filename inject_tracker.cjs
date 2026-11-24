const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'DeveloperControlPanel.jsx');
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('import AlgorithmTracker')) {
    content = content.replace(
        "import SystemMonitor from './SystemMonitor';",
        "import SystemMonitor from './SystemMonitor';\nimport AlgorithmTracker from './AlgorithmTracker';"
    );
}

// Find the dashboard tab and inject it
if (!content.includes('<AlgorithmTracker')) {
    const injectionPoint = '{activeMenu === \'dashboard\' && (';
    if (content.includes(injectionPoint)) {
        content = content.replace(
            /(\{activeMenu === 'dashboard' && \(\s*<div[^>]*>)/,
            "$1\n          <AlgorithmTracker adminId={localStorage.getItem('adminId')} />\n"
        );
    }
}

fs.writeFileSync(file, content, 'utf8');
console.log("Injected AlgorithmTracker into DeveloperControlPanel.jsx");
