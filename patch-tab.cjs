const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

if (!code.includes('setActiveTabRaw')) {
  // Replace the useState for activeTab
  code = code.replace(
    'const [activeTab, setActiveTab] = useState(\'posts\');',
    'const [activeTab, setActiveTabRaw] = useState(\'posts\');\n  const setActiveTab = (tab) => {\n    if (tab === activeTab) return;\n    withAsyncTransition(() => setActiveTabRaw(tab), 250);\n  };'
  );
  fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
  console.log('setActiveTab patched');
} else {
  console.log('Already patched');
}
