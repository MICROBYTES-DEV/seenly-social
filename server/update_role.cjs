require('dotenv').config();
const { Client, Databases } = require('node-appwrite');

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);
const DB_ID = process.env.APPWRITE_DB_ID;

async function run() {
    try {
        await databases.updateDocument(DB_ID, 'admins', '6a49f9310005b1abce99', {
            role: 'superadmin'
        });
        console.log('Successfully updated deepak1055hin@rla.du.ac.in to superadmin role!');
    } catch (e) {
        console.error('Error updating:', e);
    }
}
run();
