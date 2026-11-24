const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'DeveloperControlPanel.jsx');
let content = fs.readFileSync(file, 'utf8');

// Inject the badge at the top of the dashboard tab
if (!content.includes('Open Source Client')) {
    const badgeHTML = `
          {/* Telegram-style Open Source Badge */}
          <div className="bg-blue-900/40 border border-blue-500/30 rounded-xl p-4 mb-4 flex items-start gap-3">
            <Info className="text-blue-400 shrink-0 mt-0.5" size={20} />
            <div>
              <h4 className="text-blue-100 font-semibold mb-1">Seenly Social Open Source Client</h4>
              <p className="text-blue-200/70 text-sm leading-relaxed">
                Licensed under GPL-3.0. This frontend client is open source for transparency. 
                <strong> The Core Backend, Databases, and Algorithms remain strictly Proprietary and Closed Source.</strong>
              </p>
            </div>
          </div>
`;
    content = content.replace(
        /(<h3 className="text-xl font-bold mb-4 text-white">Dashboard Overview<\/h3>)/,
        badgeHTML + "\n          $1"
    );
    fs.writeFileSync(file, content, 'utf8');
    console.log("Added Open Source badge to DeveloperControlPanel.jsx");
} else {
    console.log("Badge already exists.");
}
