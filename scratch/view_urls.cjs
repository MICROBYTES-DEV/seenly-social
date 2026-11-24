const fs = require('fs');
try {
  const buf = fs.readFileSync('server/data/reels_fallback.json');
  // It's UTF-16 LE, let's decode it safely
  const str = buf.toString('utf16le');
  const data = JSON.parse(str);
  console.log(data.slice(0, 5).map(r => r.video_url));
} catch (e) {
  console.log('Error:', e);
}
