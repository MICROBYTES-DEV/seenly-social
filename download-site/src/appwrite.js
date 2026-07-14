import { Client, Storage, Databases, ID, Query } from 'appwrite';

const client = new Client()
  .setEndpoint('https://nyc.cloud.appwrite.io/v1')
  .setProject('69d60fbe002bae1e32d5');

export const storage = new Storage(client);
export const databases = new Databases(client);

// Appwrite config
export const BUCKET_ID = 'seenly-apk-bucket';
export const DB_ID = '69d60fe8000c9bd92750';
export const COLLECTION_ID = 'seenly-apk-releases';

export { ID, Query };
export default client;
