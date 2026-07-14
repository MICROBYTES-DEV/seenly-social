import { Client, Storage, Databases, ID, Query } from 'appwrite';

const client = new Client()
  .setEndpoint('https://nyc.cloud.appwrite.io/v1')
  .setProject('69d60fbe002bae1e32d5');

export const storage = new Storage(client);
export const databases = new Databases(client);

// Appwrite config
export const BUCKET_ID = '69d61005001ff98de6b3';
export const DB_ID = '69d60fe8000c9bd92750';
export const COLLECTION_ID = 'seenly-apk-releases';
export const REVIEWS_COLLECTION_ID = 'seenly-reviews';
export const CONTENT_COLLECTION_ID = 'seenly-site-content';

export { ID, Query };
export default client;
