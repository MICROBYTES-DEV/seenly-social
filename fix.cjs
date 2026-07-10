const fs = require('fs');
let text = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

text = text.replace(
  /\{activeTab === 'add' && \(\s*<div className=\"fixed inset-0 z-\[100\] h-\[100dvh\] w-\[100dvw\] bg-black animate-in zoom-in-95 duration-200\">\s*<CameraUpload token=\{token\} onComplete=\{handleUploadPanelComplete\} onClose=\{\(\) => setActiveTab\('home'\)\} \/>\s*\{\/\* Developer Control Panel \*\/}\s*\{activeTab === 'developer' && \(adminData\?\.role === 'superadmin' \|\| adminData\?\.role === 'developer'\) && \(\s*<div className=\"p-4 pb-24 h-full animate-in fade-in duration-200\">\s*<DeveloperControlPanel token=\{token\} onComplete=\{handleUploadPanelComplete\} \/>\s*<\/div>\s*\)\}\s*<\/div>\s*\)\}/g,
  `{activeTab === 'add' && (
          <div className="fixed inset-0 z-[100] h-[100dvh] w-[100dvw] bg-black animate-in zoom-in-95 duration-200">
            <CameraUpload token={token} onComplete={handleUploadPanelComplete} onClose={() => setActiveTab('home')} />
          </div>
        )}

        {/* Developer Control Panel */}
        {activeTab === 'developer' && (adminData?.role === 'superadmin' || adminData?.role === 'developer') && (
          <div className="p-4 pb-24 h-full animate-in fade-in duration-200">
            <DeveloperControlPanel token={token} onComplete={handleUploadPanelComplete} />
          </div>
        )}`
);

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', text);
console.log('Fixed syntax correctly');
