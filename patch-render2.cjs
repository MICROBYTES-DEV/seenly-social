const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

if (!code.includes('<GlobalLoaderOverlay isVisible={isGlobalLoading} />')) {
  // Try matching various return styles just in case
  code = code.replace(
    '  return (\n    <>',
    '  return (\n    <>\n      <GlobalLoaderOverlay isVisible={isGlobalLoading} />'
  );
  // If the space is different
  code = code.replace(
    '  return (\r\n    <>',
    '  return (\r\n    <>\r\n      <GlobalLoaderOverlay isVisible={isGlobalLoading} />'
  );
  fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
  console.log('Successfully injected GlobalLoaderOverlay into render');
} else {
  console.log('Already injected');
}
