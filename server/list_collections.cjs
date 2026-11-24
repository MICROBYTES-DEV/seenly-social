require('dotenv').config();
const { Client, Databases } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);

async function run() {
    try {
        const collections = await databases.listCollections(process.env.APPWRITE_DB_ID);
        console.log('Collections:', collections.collections.map(c => c.name + ' (' + c.$id + ')'));
    } catch(e) { console.error(e); }
}
run();
