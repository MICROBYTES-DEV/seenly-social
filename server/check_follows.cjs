require('dotenv').config();
const { Client, Databases } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);

async function run() {
    try {
        const follows = await databases.listAttributes(process.env.APPWRITE_DB_ID, 'follows');
        console.log('Follows attributes:', follows.attributes.map(a => `${a.key} (${a.type})`));
    } catch(e) { console.error(e); }
}
run();
