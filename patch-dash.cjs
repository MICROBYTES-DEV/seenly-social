const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add import
if (!content.includes('CentralManagerDashboard')) {
  content = content.replace(
    "import CentralManager from '../utils/CentralManager';",
    "import CentralManager from '../utils/CentralManager';\nimport CentralManagerDashboard from './CentralManagerDashboard';"
  );
}

// 2. Add state
if (!content.includes('const [showCentralManager')) {
  content = content.replace(
    "const [showEditProfileModal, setShowEditProfileModal] = useState(false);",
    "const [showEditProfileModal, setShowEditProfileModal] = useState(false);\n  const [showCentralManager, setShowCentralManager] = useState(false);"
  );
}

// 3. Add Dashboard Component to render
const dashboardRender = `{showCentralManager && (
        <CentralManagerDashboard 
          adminData={adminData} 
          onClose={() => setShowCentralManager(false)} 
        />
      )}`;

if (!content.includes('<CentralManagerDashboard')) {
  content = content.replace(
    "{/* Modals & Overlays */}",
    `{/* Modals & Overlays */}\n      ${dashboardRender}`
  );
}

// 4. Add button to open Dashboard (Only for admin). Let's put it in the DesktopSidebar or MobileBottomNav.
// Wait, the main App has `adminData?.email === 'vipno1official@gmail.com'`. We can add a button in the Developer tab area.
const btnHtml = `<button 
                  onClick={() => setShowCentralManager(true)}
                  className="w-full mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-3 rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all uppercase tracking-wider text-xs"
                >
                  <Shield size={16} /> Open Central Manager
                </button>`;

if (!content.includes('Open Central Manager')) {
  content = content.replace(
    "<DeveloperControlPanel token={token} onComplete={handleUploadPanelComplete} />",
    `<DeveloperControlPanel token={token} onComplete={handleUploadPanelComplete} />\n            ${btnHtml}`
  );
}

fs.writeFileSync(file, content);
console.log('Patched App for Dashboard');
