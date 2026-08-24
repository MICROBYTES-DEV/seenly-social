const fs = require('fs');
const dir = 'C:/Users/vipno/.gemini/antigravity/brain/b9cc298e-80c7-4e0d-8650-50c90ceec50e';
if (!fs.existsSync(dir + '/scratch')) fs.mkdirSync(dir + '/scratch');

fs.writeFileSync(dir + '/scratch/icon1.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="#3A125E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12 C17 12 21 8.5 21 8.5 C21 8.5 17 5 12 5 C7 5 3 8.5 3 8.5 C3 8.5 7 12 12 12 Z" /><path d="M12 12 C12 17.5 21 15 21 20 C21 23.5 17 23.5 12 23.5 C7 23.5 4 21.5 4 19" /><polygon points="10 7, 14 8.5, 10 10" fill="#3A125E" /></svg>');

fs.writeFileSync(dir + '/scratch/icon2.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="#3A125E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5 C15 2, 9 2, 6 5 C3 8, 3 14, 12 14 C21 14, 21 20, 18 23 C15 26, 9 26, 6 23" /><path d="M6 5 C9 8, 15 8, 18 5" /></svg>');

fs.writeFileSync(dir + '/scratch/icon3.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="#3A125E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 C 3 10, 8 5, 12 5 C 16 5, 21 10, 21 10 C 21 10, 16 15, 12 15 C 8 15, 3 10, 3 10 Z" /><path d="M12 15 C 8 15, 5 17.5, 5 20.5 C 5 22.5, 7 23.5, 9.5 23.5 C 14.5 23.5, 19 20, 19 16.5 C 19 13.5, 16 11, 12 11" /></svg>');

console.log('SVG files created!');
