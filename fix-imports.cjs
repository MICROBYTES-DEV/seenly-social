const fs = require('fs');
const cmPath = 'src/utils/CentralManager.js';
let cm = fs.readFileSync(cmPath, 'utf8');
cm = cm.replace(
  "import { databases, appwriteConfig } from './appwriteClient';",
  "import { databases } from '../appwrite';\nconst appwriteConfig = { databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID || 'seenly_main', usersCollectionId: 'users' };"
);
fs.writeFileSync(cmPath, cm);

const dashPath = 'src/components/CentralManagerDashboard.jsx';
let dash = fs.readFileSync(dashPath, 'utf8');
dash = dash.replace(
  "import { databases, appwriteConfig } from '../utils/appwriteClient';",
  "import { databases } from '../appwrite';\nconst appwriteConfig = { databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID || 'seenly_main', usersCollectionId: 'users' };"
);
fs.writeFileSync(dashPath, dash);
console.log('Fixed imports!');