import { Client, Databases, Permission, Role } from 'node-appwrite';

const ENDPOINT = 'https://nyc.cloud.appwrite.io/v1';
const PROJECT_ID = '69d60fbe002bae1e32d5';
const DB_ID = '69d60fe8000c9bd92750'; 
const releasesCollectionId = 'seenly-apk-releases';
const reviewsCollectionId = 'seenly-reviews';
const contentCollectionId = 'seenly-site-content';

// You must pass your API Key as an environment variable or edit it here temporarily
const API_KEY = process.env.APPWRITE_API_KEY || 'standard_7c2acfcb480f77876d630afe55d7c66136f1836f123d2825a5d0e12fee34372f3e788789845fd9a630cf4ea85b9179bd148f72d7f0c251c97d1814c1a01685a32cbcadc11ed1831d2e182eed3cee30972d3fe0168e311ad756bacb2a366dab06e5e89cf6845f1c1e1673f7664c146a2ee8cac3d91c1fecb4c0e2bf7f1e6bca4f';

if (!API_KEY) {
    console.error("❌ ERROR: APPWRITE_API_KEY environment variable is missing.");
    process.exit(1);
}

const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

const databases = new Databases(client);

const permissions = [
    Permission.read(Role.any()),
    Permission.create(Role.any()),
    Permission.update(Role.any()),
    Permission.delete(Role.any())
];

async function updatePermissions() {
    try {
        console.log("Updating permissions for Seenly APK Releases...");
        await databases.updateCollection(DB_ID, releasesCollectionId, 'Seenly APK Releases', permissions);
        
        console.log("Updating permissions for Seenly Reviews...");
        await databases.updateCollection(DB_ID, reviewsCollectionId, 'Seenly Reviews', permissions);
        
        console.log("Updating permissions for Seenly Site Content...");
        await databases.updateCollection(DB_ID, contentCollectionId, 'Seenly Site Content', permissions);

        console.log("✅ All collections updated with public access permissions!");
    } catch (err) {
        console.error("Error updating permissions:", err);
    }
}

updatePermissions();
