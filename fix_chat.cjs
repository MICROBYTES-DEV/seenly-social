const fs = require('fs');

let content = fs.readFileSync('src/components/ChatMessenger.jsx', 'utf8');

// 1. Fix Top Bar Thickness (Chat List)
content = content.replace(
  'px-5 pt-12 pb-4 flex items-center justify-between z-20 sticky top-0 bg-white/30 backdrop-blur-md',
  'px-5 py-2 flex items-center justify-between z-20 sticky top-0 bg-transparent'
);

// 1b. Fix Top Bar Thickness (Active Chat)
content = content.replace(
  'px-4 pt-10 pb-4 bg-white/60 backdrop-blur-xl border-b border-white/40 flex items-center justify-between z-20 shadow-sm sticky top-0',
  'px-4 py-2 bg-transparent flex items-center justify-between z-20 sticky top-0'
);

// 2. Fix Layout Jumping (Messages Area padding)
content = content.replace(
  'flex-1 overflow-y-auto px-4 py-6 pb-24 space-y-5 custom-scrollbar bg-transparent relative z-10',
  'flex-1 overflow-y-auto px-4 py-6 space-y-5 custom-scrollbar bg-transparent relative z-10'
);

// 2b. Fix Layout Jumping (Input Area positioning)
content = content.replace(
  'absolute bottom-0 left-0 right-0 p-4 bg-white/40 backdrop-blur-xl border-t border-white/50 z-20',
  'w-full shrink-0 p-4 bg-white/40 backdrop-blur-xl border-t border-white/50 z-20 relative'
);

// 3. Remove Floating Objects array
content = content.replace(
  /\/\/ Floating background elements generation[\s\S]*?\]\(\)\}\]\);\n/m,
  '// Floating objects removed for performance\n'
);

// 3b. Remove Floating Objects JSX
content = content.replace(
  /\{\/\* 3D Floating Objects Background \(Claymorphism\/Neumorphism\) \*\/\}[\s\S]*?<\/div>\n\n      \{\/\* Main Container \*\/\}/m,
  '{/* Main Container */}'
);

// 3c. Remove float keyframes
content = content.replace(
  /<style dangerouslySetInnerHTML=\{\{__html: `\n        @keyframes float \{[\s\S]*?\}    <\/div>\n  \);\n\}/m,
  '    </div>\n  );\n}'
);

fs.writeFileSync('src/components/ChatMessenger.jsx', content);
console.log('Fixed ChatMessenger.jsx');
