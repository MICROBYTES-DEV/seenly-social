const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

const parts = code.split('<GlobalLoaderOverlay isVisible={isGlobalLoading} />');
if (parts.length === 2) {
  let bottomHalf = parts[1];
  // Find the last '</>' in bottomHalf
  const lastTagIdx = bottomHalf.lastIndexOf('</>');
  if (lastTagIdx !== -1) {
    bottomHalf = bottomHalf.substring(0, lastTagIdx) + '\n      </Suspense>\n    </>';
  }
  code = parts[0] + '<GlobalLoaderOverlay isVisible={isGlobalLoading} />\n      <Suspense fallback={<GlobalLoaderOverlay isVisible={true} />}>' + bottomHalf;
  fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
  console.log('Suspense wrapper injected.');
} else {
  console.log('Could not find GlobalLoaderOverlay tag to inject after.');
}
