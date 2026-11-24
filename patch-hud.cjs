const fs = require('fs');
let code = fs.readFileSync('src/components/ReelsViewer.jsx', 'utf8');

const targetStr = `                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          setShowSettingsSheet(false);
                          setIsHUDEditMode(true);
                        }}
                      >
                        <Settings size={20} />
                        Edit HUD Layout
                      </button>`;

const replacementStr = `                      {(userRole === 'admin' || userRole === 'developer' || userRole === 'superadmin') && (
                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          setShowSettingsSheet(false);
                          setIsHUDEditMode(true);
                        }}
                      >
                        <Settings size={20} />
                        Edit HUD Layout
                      </button>
                      )}`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replacementStr);
  fs.writeFileSync('src/components/ReelsViewer.jsx', code);
  console.log('ReelsViewer patched successfully for HUD Edit permissions.');
} else {
  console.log('Could not find target string in ReelsViewer.');
}
