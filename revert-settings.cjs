const fs = require('fs');
let code = fs.readFileSync('src/components/DeveloperControlPanel.jsx', 'utf8');

// Reverse patch
const targetState = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic
  const [isInternalLoading, setIsInternalLoading] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setIsInternalLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);`;
const replacementState = `  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic`;

code = code.replace(targetState, replacementState);

const targetReturnStart = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">
      {isInternalLoading ? (
        <div className="flex flex-col items-center justify-center py-20 opacity-70">
          <div className="w-10 h-10 border-4 border-[#9b62ff] border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm tracking-widest text-[#9b62ff] uppercase font-bold animate-pulse">Syncing Admin Data...</p>
        </div>
      ) : (
        <>`;
const replacementReturnStart = `  return (
    <div className="max-w-7xl mx-auto space-y-6 text-white pb-20">`;

code = code.replace(targetReturnStart, replacementReturnStart);

const targetReturnEnd = `        </>
      )
      }
    </div>`;
const replacementReturnEnd = `    </div>`;
code = code.replace(targetReturnEnd, replacementReturnEnd);

fs.writeFileSync('src/components/DeveloperControlPanel.jsx', code);
console.log('Reverted DeveloperControlPanel.jsx.');
