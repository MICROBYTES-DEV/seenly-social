const fs = require('fs');
let css = fs.readFileSync('src/index.css', 'utf8');

css = css.replace(
  '  background: rgba(10, 10, 10, 0.7); /* glass transparent dark black */\n  backdrop-filter: blur(8px);\n  -webkit-backdrop-filter: blur(8px);',
  '  background: #3A125E; /* solid color */\n'
);

css = css.replace(
  '.magic-add-wrapper::before,\n.magic-add-wrapper::after {\n  content: \'\';\n  position: absolute;\n  inset: -1.5px; /* thin border */\n  border-radius: 11px;\n  background: conic-gradient(from var(--angle), #00FFFF, #9B51E0, #3A125E, #9B51E0, #00FFFF);\n  animation: spin-gradient 3s linear infinite;\n  z-index: 0;\n}',
  '.magic-add-wrapper::before,\n.magic-add-wrapper::after {\n  display: none;\n}'
);

css = css.replace(
  '.magic-add-wrapper::before {\n  filter: blur(10px);\n  opacity: 0.5;\n}',
  ''
);

fs.writeFileSync('src/index.css', css);
console.log('Fixed index.css');
