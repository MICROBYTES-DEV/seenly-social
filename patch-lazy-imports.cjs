const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

// 1. Ensure Suspense and lazy are imported from React
if (!code.includes('Suspense, lazy')) {
  code = code.replace(
    'import React, { useState, useEffect, useRef, useMemo, useCallback } from \'react\';',
    'import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from \'react\';'
  );
}

// 2. Replace static imports with lazy imports
const lazyImports = [
  'FirebaseLogin',
  'CameraUpload',
  'DeveloperControlPanel',
  'PYQAssistant',
  'ChatMessenger',
  'StorageManager',
  'ThreadsView',
  'CentralManagerDashboard',
  'ProfileDashboard',
  'OnboardingSetupModal'
];

lazyImports.forEach(component => {
  const importRegex = new RegExp(`import\\s+${component}\\s+from\\s+['"]\\.\\/${component}['"];`, 'g');
  code = code.replace(importRegex, `const ${component} = lazy(() => import('./${component}'));`);
});

// Write it back
fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
console.log('App patched with lazy imports.');
