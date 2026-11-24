import 'dotenv/config';
import { Reel } from './src/db.js';

async function update() {
  try {
    const reels = await Reel.find({});
    console.log(`Found ${reels.length} reels. Syncing creator details to Preetam's ID...`);
    for (const reel of reels) {
      const reelId = reel.id || reel._id || reel.$id;
      if (reelId) {
        await Reel.findByIdAndUpdate(reelId, {
          creator_id: '69d663c300013ae31bb4',
          creator_name: 'Preetam Singh Yadav ',
          creator_handle: 'preetam',
          creator_avatar: 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png'
        });
      }
    }
    console.log('Successfully synced all reels to the testing admin!');
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
}
update();
