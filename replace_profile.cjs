const fs = require('fs');

const targetFile = 'src/components/PixelPerfectSocialApp.jsx';
let lines = fs.readFileSync(targetFile, 'utf8').split('\n');

const startIdx = lines.findIndex(l => l.includes(') : (') && lines[lines.indexOf(l) + 1] && lines[lines.indexOf(l) + 1].includes('<div className="p-4 pb-24 flex flex-col gap-5 animate-in fade-in duration-200">'));
const endIdx = lines.findIndex((l, i) => i > startIdx && l.includes('</main>') && lines[i-1].includes(')}'));

if (startIdx === -1 || endIdx === -1) {
  console.log('Markers not found!');
  console.log(startIdx, endIdx);
  process.exit(1);
}

// Extract the block
let blockLines = lines.slice(startIdx + 1, endIdx - 2); 
let blockStr = blockLines.join('\n');

// 1. Wrap in IIFE
blockStr = `          ) : (() => {\n            const profileToShow = (selectedProfileId && selectedProfileId !== adminId) ? (allUsers.find(u => String(u._id || u.id) === String(selectedProfileId)) || adminData) : adminData;\n            const isOwnProfile = !selectedProfileId || String(selectedProfileId) === String(adminId);\n            return (\n` + blockStr;
blockStr += `\n          );\n          })()`;

// 2. Replace adminData properties safely with profileToShow
// We only want to replace adminData when it's accessing profile fields
blockStr = blockStr.replace(/adminData\?\./g, 'profileToShow?.');
blockStr = blockStr.replace(/adminData\.bio/g, 'profileToShow.bio');
blockStr = blockStr.replace(/adminData\.tags/g, 'profileToShow.tags');
blockStr = blockStr.replace(/adminData\.followers_list/g, 'profileToShow.followers_list');
blockStr = blockStr.replace(/adminData\.following_list/g, 'profileToShow.following_list');

// 3. Fix Reels filtering logic inside the profile block
const oldReelsCheck = `const myReels = allReelsFull.filter(r => String(r.creator_id) === String(adminId) || r.creator_name === adminData?.name);`;
const newReelsCheck = `const currentProfileId = profileToShow?._id || profileToShow?.id || adminId;
                      const myReels = allReelsFull.filter(r => String(r.creator_id) === String(currentProfileId) || r.creator_name === profileToShow?.name);`;
blockStr = blockStr.replace(oldReelsCheck, newReelsCheck);

const oldReelsCountCheck = `{(allReelsFull.filter(r => String(r.creator_id) === String(adminId) || r.creator_name === adminData?.name)).length}`;
const newReelsCountCheck = `{(allReelsFull.filter(r => String(r.creator_id) === String(profileToShow?._id || profileToShow?.id || adminId) || r.creator_name === profileToShow?.name)).length}`;
blockStr = blockStr.replace(oldReelsCountCheck, newReelsCountCheck);

// 4. Wrap Quick Actions Row
const quickActionsStart = `{/* Quick Actions Row */}`;
const quickActionsEnd = `            </div>\n\n            {/* Content Tabs Navigation */}`;
const quickActionsStartIdx = blockStr.indexOf(quickActionsStart);
const quickActionsEndIdx = blockStr.indexOf(quickActionsEnd);

if (quickActionsStartIdx !== -1 && quickActionsEndIdx !== -1) {
  const newQuickActionsBlock = `{/* Quick Actions Row */}
            {isOwnProfile ? (
              <div className="grid grid-cols-3 gap-3 shrink-0">
                <button 
                  onClick={() => setActiveTab('add')}
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#3A125E] text-white text-[10px] font-black uppercase tracking-wider shadow-[0_4px_12px_rgba(58,18,94,0.15)] cursor-pointer hover:bg-[#3A125E]/90 transition-all"
                >
                  <Play size={12} fill="white" />
                  New Routine
                </button>
                <button 
                  onClick={openEditProfileModal}
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-[#3A125E]/15 text-[#3A125E] text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-gray-50 transition-all"
                >
                  <UserCog size={12} />
                  Edit Profile
                </button>
                <button 
                  onClick={() => setShowSettingsModal(true)}
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-[#3A125E]/15 text-[#3A125E] text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-gray-50 transition-all"
                >
                  <Settings size={12} />
                  Settings
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 shrink-0">
                <button 
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#3A125E] text-white text-[10px] font-black uppercase tracking-wider shadow-[0_4px_12px_rgba(58,18,94,0.15)] cursor-pointer hover:bg-[#3A125E]/90 transition-all"
                >
                  <UserCog size={12} />
                  Follow
                </button>
                <button 
                  className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-[#3A125E]/15 text-[#3A125E] text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-gray-50 transition-all"
                >
                  <MessageSquare size={12} />
                  Message
                </button>
              </div>
            )}`;
  
  blockStr = blockStr.substring(0, quickActionsStartIdx) + newQuickActionsBlock + blockStr.substring(quickActionsEndIdx - 13);
}

const finalLines = [
  ...lines.slice(0, startIdx),
  blockStr,
  ...lines.slice(endIdx - 1)
];

fs.writeFileSync(targetFile, finalLines.join('\n'));
console.log('Successfully updated profile render logic!');
