const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

if (!code.includes('<GlobalLoaderOverlay isVisible={isGlobalLoading} />')) {
  // Find the start of the main return block
  const searchStr = '  return (\n    <>\n      {(isLoading || isFadingOutSplash) && (';
  if (code.includes(searchStr)) {
    code = code.replace(
      searchStr,
      '  return (\n    <>\n      <GlobalLoaderOverlay isVisible={isGlobalLoading} />\n      {(isLoading || isFadingOutSplash) && ('
    );
    fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
    console.log('Successfully injected GlobalLoaderOverlay into render');
  } else {
    console.log('Could not find the return block string');
  }
} else {
  console.log('Already injected');
}
