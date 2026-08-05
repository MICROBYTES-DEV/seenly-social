const fs = require('fs');
let code = fs.readFileSync('src/components/DeveloperControlPanel.jsx', 'utf8');

// 1. Add state and effect
const targetState = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic`;
const replacementState = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic
  const [isInternalLoading, setIsInternalLoading] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsInternalLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);`;
  
if (!code.includes('isInternalLoading')) {
  code = code.replace(targetState, replacementState);
}

// 2. Wrap the return.
// The main return is near the end, but there are multiple early returns.
// The main return looks like:
//   return (
//     <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">
const targetReturn = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">`;
const replacementReturn = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">
      {isInternalLoading ? (
        <div className="flex flex-col items-center justify-center py-20 opacity-70">
          <div className="w-10 h-10 border-4 border-[#9b62ff] border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm tracking-widest text-[#9b62ff] uppercase font-bold animate-pulse">Syncing Admin Data...</p>
        </div>
      ) : (
        <>`;

if (code.includes(targetReturn) && !code.includes('Syncing Admin Data...')) {
  code = code.replace(targetReturn, replacementReturn);
  
  // 3. Find the LAST </div> that matches the opening <div className="max-w-7xl...
  // We can do this safely by matching the end of the file.
  // The file ends with:
  //     </div>
  //   );
  // }
  
  // Let's replace the last </div>
  const lastDivIdx = code.lastIndexOf('    </div>');
  if (lastDivIdx !== -1) {
    code = code.substring(0, lastDivIdx) + '        </>\n      )\n      }\n' + code.substring(lastDivIdx);
  }
}

fs.writeFileSync('src/components/DeveloperControlPanel.jsx', code);
console.log('Patched DeveloperControlPanel.jsx safely.');
