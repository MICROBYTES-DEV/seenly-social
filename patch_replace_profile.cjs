const fs = require('fs');
let code = fs.readFileSync('replace_profile.cjs', 'utf8');
code = code.replace(/\.\.\.lines\.slice\(0, startIdx \+ 1\),/, '...lines.slice(0, startIdx),');
fs.writeFileSync('replace_profile.cjs', code);
console.log('Fixed replace_profile.cjs');
