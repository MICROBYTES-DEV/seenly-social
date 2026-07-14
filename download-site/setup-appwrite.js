import { Client, Databases } from 'node-appwrite';
import 'dotenv/config';

// Replace these with your actual Appwrite Project ID and Endpoint
const PROJECT_ID = '69d60fbe002bae1e32d5'; 
const ENDPOINT = 'https://nyc.cloud.appwrite.io/v1';

// You must pass your API Key as an environment variable or edit it here temporarily
const API_KEY = process.env.APPWRITE_API_KEY;

if (!API_KEY) {
    console.error("❌ ERROR: APPWRITE_API_KEY environment variable is missing.");
    console.error("Please run the script like this: APPWRITE_API_KEY='your_api_key' node setup-appwrite.js");
    console.error("Or create a .env file with APPWRITE_API_KEY=your_api_key");
    process.exit(1);
}

const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

const databases = new Databases(client);

// The Database ID we are using
const DB_ID = '69d60fe8000c9bd92750';

async function setup() {
    console.log("🚀 Starting Appwrite Database Setup for Seenly Web...");

    // 1. Setup APK Releases Collection (if not fully configured)
    const releasesCollectionId = 'seenly-apk-releases';
    try {
        console.log(`\n📦 Checking Collection: ${releasesCollectionId}`);
        await databases.getCollection(DB_ID, releasesCollectionId);
        console.log("✅ Collection exists. Ensuring new attributes exist...");
        
        try {
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'screenshotIds', 65535, false, undefined, true); // array
            console.log("✅ Added 'screenshotIds' attribute.");
        } catch (e) {
            if (e.code !== 409) console.log("Warning for screenshotIds:", e.message);
        }
    } catch (err) {
        if (err.code === 404) {
            console.log("Creating collection...");
            await databases.createCollection(DB_ID, releasesCollectionId, 'Seenly APK Releases');
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'fileId', 255, true);
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'iconId', 255, false);
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'fileName', 255, true);
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'version', 50, true);
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'changelog', 65535, false);
            await databases.createIntegerAttribute(DB_ID, releasesCollectionId, 'fileSize', true);
            await databases.createIntegerAttribute(DB_ID, releasesCollectionId, 'downloads', false, 0);
            await databases.createStringAttribute(DB_ID, releasesCollectionId, 'screenshotIds', 65535, false, undefined, true); // array
            await databases.createDatetimeAttribute(DB_ID, releasesCollectionId, 'uploadedAt', true);
            console.log("✅ Collection created successfully!");
        }
    }

    // 2. Setup Reviews Collection
    const reviewsCollectionId = 'seenly-reviews';
    try {
        console.log(`\n💬 Checking Collection: ${reviewsCollectionId}`);
        await databases.getCollection(DB_ID, reviewsCollectionId);
        console.log("✅ Collection exists.");
    } catch (err) {
        if (err.code === 404) {
            console.log("Creating collection...");
            await databases.createCollection(DB_ID, reviewsCollectionId, 'Seenly Reviews');
            await databases.createStringAttribute(DB_ID, reviewsCollectionId, 'text', 5000, true);
            await databases.createIntegerAttribute(DB_ID, reviewsCollectionId, 'rating', true, 5, 1, 5);
            await databases.createStringAttribute(DB_ID, reviewsCollectionId, 'reply', 5000, false);
            await databases.createStringAttribute(DB_ID, reviewsCollectionId, 'appVersion', 50, false);
            await databases.createDatetimeAttribute(DB_ID, reviewsCollectionId, 'createdAt', true);
            console.log("✅ Collection created successfully!");
        }
    }

    // 3. Setup Site Content (CMS) Collection
    const contentCollectionId = 'seenly-site-content';
    try {
        console.log(`\n🎨 Checking Collection: ${contentCollectionId}`);
        await databases.getCollection(DB_ID, contentCollectionId);
        console.log("✅ Collection exists.");
    } catch (err) {
        if (err.code === 404) {
            console.log("Creating collection...");
            await databases.createCollection(DB_ID, contentCollectionId, 'Seenly Site Content');
            await databases.createStringAttribute(DB_ID, contentCollectionId, 'layoutData', 65535, true);
            await databases.createDatetimeAttribute(DB_ID, contentCollectionId, 'updatedAt', true);
            console.log("✅ Collection created successfully!");
            
            // Wait a moment for attributes to be created before inserting default document
            console.log("Waiting for attributes to be ready...");
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            const defaultLayout = {
                heroTitle: "Experience Seenly",
                heroSubtitle: "Connect, share clips, and interact with the world through a pixel-perfect interface designed for speed and breathtaking beauty.",
                buttonText: "Download APK Now",
                features: [
                    { title: "Lightning Fast", desc: "Native GPU rendering ensures perfectly smooth scrolling and instant, buffer-free video playback across all devices." },
                    { title: "Cross-Platform UI", desc: "A beautifully adaptive, fluid interface that scales flawlessly, looking stunning on mobile screens and PC monitors alike." },
                    { title: "Privacy Focused", desc: "Built with strict data protection protocols, ensuring your media, interactions, and personal information stay completely yours." }
                ]
            };

            await databases.createDocument(DB_ID, contentCollectionId, 'main-layout', {
                layoutData: JSON.stringify(defaultLayout),
                updatedAt: new Date().toISOString()
            });
            console.log("✅ Default CMS layout document created!");
        }
    }

    console.log("\n🎉 Setup Complete! Your database is ready for the new features.");
}

setup().catch(console.error);
