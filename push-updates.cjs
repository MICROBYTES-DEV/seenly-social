const { execSync } = require('child_process');

try {
  execSync('git add .', { stdio: 'inherit' });
  execSync('git commit -m "fix: remove crossOrigin blocking video, use source tags for mobile compat"', { stdio: 'inherit' });
  execSync('git push', { stdio: 'inherit' });
  console.log('Successfully pushed updates.');
} catch (error) {
  console.error('Error during git operations:', error);
}
