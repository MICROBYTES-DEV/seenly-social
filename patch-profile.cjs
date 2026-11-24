const fs = require('fs');
let code = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8');

if (!code.includes('AdvancedVideoPlayer')) {
  // 1. Add import
  code = code.replace(
    'import React, { useState, useEffect } from \'react\';',
    'import React, { useState, useEffect } from \'react\';\nimport AdvancedVideoPlayer from \'./AdvancedVideoPlayer\';'
  );
  
  // 2. Replace video tag
  // We will use regex to find the specific video tag pattern
  code = code.replace(
    /<video\s+src=\{resolveMediaUrl\(mediaUrl\)\}\s+className="w-full h-full object-contain"\s+muted loop playsInline autoPlay\s*\/>/g,
    '<AdvancedVideoPlayer src={resolveMediaUrl(mediaUrl)} className="w-full h-full object-contain bg-black" autoPlay={true} loop={true} muted={true} minimal={true} />'
  );
  
  fs.writeFileSync('src/components/ProfileDashboard.jsx', code);
  console.log('ProfileDashboard patched for video');
} else {
  console.log('Already patched');
}
