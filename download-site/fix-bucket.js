import { Client, Storage, Permission, Role } from 'node-appwrite';

const ENDPOINT = 'https://nyc.cloud.appwrite.io/v1';
const PROJECT_ID = '69d60fbe002bae1e32d5';
const BUCKET_ID = '69d61005001ff98de6b3';

const API_KEY = process.env.APPWRITE_API_KEY || 'standard_7c2acfcb480f77876d630afe55d7c66136f1836f123d2825a5d0e12fee34372f3e788789845fd9a630cf4ea85b9179bd148f72d7f0c251c97d1814c1a01685a32cbcadc11ed1831d2e182eed3cee30972d3fe0168e311ad756bacb2a366dab06e5e89cf6845f1c1e1673f7664c146a2ee8cac3d91c1fecb4c0e2bf7f1e6bca4f';

const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

const storage = new Storage(client);

const permissions = [
    Permission.read(Role.any()),
    Permission.create(Role.any()),
    Permission.update(Role.any()),
    Permission.delete(Role.any())
];

async function fixBucket() {
    try {
        console.log("Creating Storage Bucket...");
        await storage.createBucket(BUCKET_ID, 'Seenly APK Storage', permissions, false, true, 2000000000, ['jpg', 'png', 'apk', 'zip', 'jpeg', 'webp'], 'none', false, false);
        console.log("✅ Bucket created with public access permissions!");
    } catch (err) {
        if (err.code === 409) {
            console.log("Bucket already exists. Updating permissions...");
            await storage.updateBucket(BUCKET_ID, 'Seenly APK Storage', permissions);
        } else {
            console.error("Error creating bucket:", err);
        }
    }
}

fixBucket();
