const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

// Replace Feed video player
const target1 = `<AdvancedVideoPlayer 
                                  src={resolveMediaUrl(mediaUrl)} 
                                  className="w-full h-auto min-h-[300px] max-h-[550px] block"
                                  autoPlay={true}
                                  loop={true}
                                  muted={true}
                                />`;
const replacement1 = `<AdvancedVideoPlayer 
                                  src={resolveMediaUrl(mediaUrl)} 
                                  poster={post.cover_image_url || post.image_url ? resolveMediaUrl(post.cover_image_url || post.image_url) : undefined}
                                  className="w-full h-auto min-h-[300px] max-h-[550px] block"
                                  autoPlay={true}
                                  loop={true}
                                  muted={true}
                                />`;

code = code.replace(target1, replacement1);

// Replace Stories video player
const target2 = `<AdvancedVideoPlayer 
                                    src={resolveMediaUrl(story.video_url || story.media_url || story.cover_image_url)} 
                                    className="w-full h-full object-cover"
                                    minimal={true}
                                  />`;
const replacement2 = `<AdvancedVideoPlayer 
                                    src={resolveMediaUrl(story.video_url || story.media_url || story.cover_image_url)} 
                                    poster={story.thumbnail || story.cover_image_url ? resolveMediaUrl(story.thumbnail || story.cover_image_url) : undefined}
                                    className="w-full h-full object-cover"
                                    minimal={true}
                                  />`;

code = code.replace(target2, replacement2);

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
console.log('App patched successfully for posters.');
