const fs = require('fs'); 
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

// 1. Add import
if (!code.includes('GlobalLoaderOverlay')) {
  code = code.replace(
    'import AdvancedVideoPlayer from \'./AdvancedVideoPlayer\';',
    'import AdvancedVideoPlayer from \'./AdvancedVideoPlayer\';\nimport GlobalLoaderOverlay from \'./GlobalLoaderOverlay\';'
  );
}

// 2. Add state and transition function
if (!code.includes('isGlobalLoading')) {
  code = code.replace(
    'const [showSettingsModal, setShowSettingsModal] = useState(false);',
    'const [showSettingsModal, setShowSettingsModal] = useState(false);\n  const [isGlobalLoading, setIsGlobalLoading] = useState(false);\n  const withAsyncTransition = (action, duration = 400) => { setIsGlobalLoading(true); setTimeout(() => { action(); setIsGlobalLoading(false); }, duration); };'
  );
}

// 3. Render the overlay inside the main return
if (!code.includes('<GlobalLoaderOverlay')) {
  code = code.replace(
    '<div className="relative z-10 h-full overflow-hidden flex flex-col bg-white">',
    '<GlobalLoaderOverlay isVisible={isGlobalLoading} />\n      <div className="relative z-10 h-full overflow-hidden flex flex-col bg-white">'
  );
}

// 4. Update the settings click in the header
if (!code.includes('withAsyncTransition(() => setShowSettingsModal(true))')) {
  code = code.replace(
    'setShowSettingsModal={setShowSettingsModal}',
    'setShowSettingsModal={(val) => { if(val) { withAsyncTransition(() => setShowSettingsModal(true)); } else { setShowSettingsModal(false); } }}'
  );
}

// 5. Update developer tab click in Settings Modal
if (!code.includes('withAsyncTransition(() => { setActiveTab(\'developer\')')) {
  code = code.replace(
    /setActiveTab\('developer'\);\s*setShowSettingsModal\(false\);/g,
    'withAsyncTransition(() => { setActiveTab(\'developer\'); setShowSettingsModal(false); });'
  );
}

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
console.log('PixelPerfectSocialApp patched for Async UI Transitions');
