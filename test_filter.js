const API_URL = 'http://localhost:4000';
const identityId = '69d663c300013ae31bb4'; // Admin ID
Promise.all([
    fetch(API_URL + '/api/reels?limit=1000').then(r=>r.json()),
    fetch(API_URL + '/api/news?limit=1000').then(r=>r.json())
]).then(([reelsData, postsData]) => {
    const myReels = (reelsData.data || []).filter(r => r.creator_id === identityId);
    console.log('My Reels:', myReels.map(r=>r.id || r._id));
    
    const myPosts = (postsData.data || []).filter(p => p.author_id === identityId || p.creator_id === identityId || (p.creator && (p.creator.id === identityId || p.creator._id === identityId)));
    console.log('My Posts:', myPosts.map(p=>p.id || p._id));
}).catch(console.error);
