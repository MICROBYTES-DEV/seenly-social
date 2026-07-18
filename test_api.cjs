fetch('https://alok-backend-qyll.onrender.com/api/reels')
  .then(r => r.json())
  .then(d => {
     console.log('Is Array?', Array.isArray(d));
     if (!Array.isArray(d)) {
       console.log('Object keys:', Object.keys(d));
       console.log('Data is array?', Array.isArray(d.data));
       if (Array.isArray(d.data)) console.log('Data length:', d.data.length);
     } else {
       console.log('Array length:', d.length);
     }
  })
  .catch(console.error);
