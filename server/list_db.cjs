require('dotenv').config();
const { Client, Databases, Query } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const DB_ID = process.env.APPWRITE_DB_ID;

async function run() {
    try {
        const response = await databases.listDocuments(DB_ID, 'admins', [
            Query.limit(100)
        ]);
        console.log('Users:', response.documents.map(d => ({id: d.$id, email: d.email, role: d.role})));
    } catch (e) {
        console.error(e);
    }
}
run();
