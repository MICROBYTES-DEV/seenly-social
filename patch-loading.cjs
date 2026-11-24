const fs = require('fs');

function patchComments() {
  let code = fs.readFileSync('src/components/CommentsSection.jsx', 'utf8');
  const target = `const loadComments = async () => {
    setLoading(true);
    try {
      const res = await fetch(\`\${API_URL}/api/reels/\${reelId}/comments\`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };`;
  const replacement = `const loadComments = async () => {
    setLoading(true);
    const minDelay = new Promise(resolve => setTimeout(resolve, 600));
    try {
      const res = await fetch(\`\${API_URL}/api/reels/\${reelId}/comments\`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      await minDelay;
      setLoading(false);
    }
  };`;
  
  if (code.includes('setLoading(false);')) {
    code = code.replace(target, replacement);
    fs.writeFileSync('src/components/CommentsSection.jsx', code);
    console.log('Comments patched.');
  }
}

function patchProfile() {
  let code = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8');
  const target = `const fetchProfileData = async () => {
    if (!profileUserId) return;
    setLoading(true);
    try {
      // Fetch posts`;
  
  const replacement = `const fetchProfileData = async () => {
    if (!profileUserId) return;
    setLoading(true);
    const minDelay = new Promise(resolve => setTimeout(resolve, 700));
    try {
      // Fetch posts`;

  const target2 = `} finally {
      setLoading(false);
    }`;

  const replacement2 = `} finally {
      await minDelay;
      setLoading(false);
    }`;
    
  if (code.includes('fetchProfileData')) {
    code = code.replace(target, replacement);
    code = code.replace(target2, replacement2);
    fs.writeFileSync('src/components/ProfileDashboard.jsx', code);
    console.log('Profile patched.');
  }
}

patchComments();
patchProfile();
