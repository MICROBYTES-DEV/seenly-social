const fs = require('fs');
const files = [
  'src/components/PixelPerfectSocialApp.jsx',
  'src/components/ReelsViewer.jsx',
  'src/components/SocialApp.jsx',
  'src/components/ThreadsView.jsx',
  'src/components/XInstaHybridModal.jsx',
  'src/components/CommentsSection.jsx'
];

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  console.log(`\n=== ${f} ===`);
  const lines = content.split('\n');
  lines.forEach((l, i) => {
    if (l.includes('resolveMediaUrl') || l.includes('getRefinedAvatar') || l.includes('getViewerAvatar') || l.includes('getCommentAvatar') || l.includes('photo-1500648767791') || l.includes('ui-avatars')) {
      console.log(`${i+1}: ${l.trim()}`);
    }
  });
});
