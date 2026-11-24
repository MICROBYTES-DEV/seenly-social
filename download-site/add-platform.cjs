const {Client, ID} = require('node-appwrite');

const client = new Client()
    .setEndpoint('https://nyc.cloud.appwrite.io/v1')
    .setProject('69d60fbe002bae1e32d5')
    .setKey('standard_7c2acfcb480f77876d630afe55d7c66136f1836f123d2825a5d0e12fee34372f3e788789845fd9a630cf4ea85b9179bd148f72d7f0c251c97d1814c1a01685a32cbcadc11ed1831d2e182eed3cee30972d3fe0168e311ad756bacb2a366dab06e5e89cf6845f1c1e1673f7664c146a2ee8cac3d91c1fecb4c0e2bf7f1e6bca4f');

// Appwrite has a 'Project' API for Server SDKs in some versions, but standard Node-Appwrite Project API might not be exposed.
// Let's test if we can fetch something or if we can make a raw HTTP request using the API key.

async function addPlatform() {
    try {
        const fetch = require('node-fetch'); // we can use native fetch in node 18+
        const response = await globalThis.fetch('https://nyc.cloud.appwrite.io/v1/projects/69d60fbe002bae1e32d5/platforms', {
            method: 'POST',
            headers: {
                'X-Appwrite-Project': '69d60fbe002bae1e32d5',
                'X-Appwrite-Key': 'standard_7c2acfcb480f77876d630afe55d7c66136f1836f123d2825a5d0e12fee34372f3e788789845fd9a630cf4ea85b9179bd148f72d7f0c251c97d1814c1a01685a32cbcadc11ed1831d2e182eed3cee30972d3fe0168e311ad756bacb2a366dab06e5e89cf6845f1c1e1673f7664c146a2ee8cac3d91c1fecb4c0e2bf7f1e6bca4f',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                platformId: ID.unique(),
                type: 'web',
                name: 'Render Site',
                key: 'dencewance.onrender.com'
            })
        });
        
        const data = await response.json();
        console.log('Platform add response:', data);
    } catch(e) {
        console.error('Error:', e);
    }
}

addPlatform();
