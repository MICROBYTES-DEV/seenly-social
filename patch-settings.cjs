const fs = require('fs');

let code = fs.readFileSync('src/components/DeveloperControlPanel.jsx', 'utf8');

if (!code.includes('isInternalLoading')) {
  // Add state and effect
  const target = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic`;
  const replacement = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic
  const [isInternalLoading, setIsInternalLoading] = useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsInternalLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);`;
  
  code = code.replace(target, replacement);

  // Wrap the return body
  const returnTarget = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">`;
  const returnReplacement = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">
      {isInternalLoading ? (
        <div className="flex flex-col items-center justify-center py-20 opacity-70">
          <div className="w-10 h-10 border-4 border-[#9b62ff] border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm tracking-widest text-[#9b62ff] uppercase font-bold animate-pulse">Syncing Admin Data...</p>
        </div>
      ) : (
        <>`;
  
  code = code.replace(returnTarget, returnReplacement);

  // Close the fragment at the end
  // Find the last </div> before the final export or just replace the last </div>
  const lastDivIdx = code.lastIndexOf('</div>');
  code = code.substring(0, lastDivIdx) + '        </>\n      )\n    }\n' + code.substring(lastDivIdx);

  fs.writeFileSync('src/components/DeveloperControlPanel.jsx', code);
  console.log('DeveloperControlPanel patched for loading.');
}
