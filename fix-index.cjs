const fs = require('fs');
let code = fs.readFileSync('src/index.jsx', 'utf8');
code = code.replace(');\n}\n', '');
code = code.replace(');\r\n}\r\n', '');
fs.writeFileSync('src/index.jsx', code);
