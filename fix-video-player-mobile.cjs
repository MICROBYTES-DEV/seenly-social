const fs = require('fs');
let code = fs.readFileSync('src/components/AdvancedVideoPlayer.jsx', 'utf8');

code = code.replace(
  "const [preloadState, setPreloadState] = useState('none');",
  "const [preloadState, setPreloadState] = useState('metadata');"
);

code = code.replace(
  `        <video
          ref={videoRef}
          src={src}
          poster={poster}
          className="w-full h-full block object-cover"
          preload={preloadState}
          fetchpriority={isVisible ? "high" : "low"}
          /* autoPlay removed to rely on IntersectionObserver */
          loop={minimal ? true : loop}
          muted={isMuted}`,
  `        <video
          ref={videoRef}
          src={src}
          poster={poster}
          className="w-full h-full block object-cover"
          preload={preloadState}
          playsInline
          fetchpriority={isVisible ? "high" : "low"}
          /* autoPlay removed to rely on IntersectionObserver */
          loop={minimal ? true : loop}
          muted={isMuted}`
);

fs.writeFileSync('src/components/AdvancedVideoPlayer.jsx', code);
console.log('Fixed video player');
