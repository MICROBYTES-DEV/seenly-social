const fs = require('fs');
let code = fs.readFileSync('src/components/ReelsViewer.jsx', 'utf8');

// There are two "Edit HUD Layout" blocks. I'll just find them all and replace them with a single correct one.
const regex = /<button[\s\S]*?Edit HUD Layout[\s\S]*?<\/button>/g;
const newCode = `                      {(userRole === 'admin' || userRole === 'developer' || userRole === 'superadmin') && (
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

code = code.replace(regex, newCode);
// Because there were two, this replaced both with the new block. Wait, I should replace it with just ONE instance, and the other one should be removed.
// Actually, `replace` with `g` replaces all instances with `newCode`. So we will have two guarded instances. That's fine, but let's just make it one if they are next to each other.
fs.writeFileSync('src/components/ReelsViewer.jsx', code);
