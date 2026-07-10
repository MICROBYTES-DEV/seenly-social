const { Client, Databases } = require('node-appwrite');
require('dotenv').config({path: './server/.env'});

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const DB_ID = process.env.APPWRITE_DB_ID;

const payload = { badge_type: 'green', is_verified: true, author_is_verified: true };

Promise.all([
    databases.updateDocument(DB_ID, 'news', '69e3b8df0008589b84df', payload),
    databases.updateDocument(DB_ID, 'news', '69e3b8ad000330fde5dc', payload)
]).then(res => console.log('Successfully updated Appwrite:', res.map(r=>r.$id)))
  .catch(console.error);
