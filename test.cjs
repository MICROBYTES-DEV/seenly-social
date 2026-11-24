const { Client, Databases } = require('node-appwrite');
const client = new Client()
    .setEndpoint('https://nyc.cloud.appwrite.io/v1')
    .setProject('69d60fbe002bae1e32d5')
    .setKey('standard_2780a9fe426037fd0e1154abfe9359e2c45a0a94dd77b26afd155188750751e731a3d495137d0b9ce018850e43bdd62a0a109f6776a171860699063377be7de3bf45795fc3e9a1114a719bbefa1125a09aef9723b6bad7085add24cc3d343c6c2b1bc333c4dcddbc2de07c0add7bd332a1981d26fff44f66006534c0e31c8882');
const databases = new Databases(client);
databases.listCollections('69d60fe8000c9bd92750').then(res => {
    console.log(JSON.stringify(res.collections.map(c => ({name: c.name, id: c.$id}))));
}).catch(console.error);
