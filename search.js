const fs = require('fs');
const lines = fs.readFileSync('C:/Users/vipno/.gemini/antigravity/brain/453ebeb3-d1b8-4ed8-aa32-8e5538ac1040/.system_generated/logs/transcript.jsonl', 'utf-8').split('\n');
lines.forEach(l => {
  if(l.toLowerCase().includes('password') && l.toLowerCase().includes('supabase')) {
    console.log(l.substring(0, 300));
  }
});
