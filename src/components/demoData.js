/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * Comprehensive Offline Fallback Dataset
 * Ensures Seenly renders 100% complete, vibrant, and pixel-perfect even without an internet connection.
 */

export const generateOfflineAvatar = (name = 'User') => {
  const cleanName = String(name || 'User').trim();
  const initial = cleanName.charAt(0).toUpperCase() || 'U';
  const palette = [
    { bg: '#3A125E', text: '#FFD700' },
    { bg: '#4F46E5', text: '#FFFFFF' },
    { bg: '#059669', text: '#FFFFFF' },
    { bg: '#DC2626', text: '#FFFFFF' },
    { bg: '#7C3AED', text: '#FFFFFF' },
    { bg: '#D97706', text: '#FFFFFF' },
    { bg: '#2563EB', text: '#FFFFFF' }
  ];
  const colorIndex = (cleanName.charCodeAt(0) + cleanName.length) % palette.length;
  const { bg, text } = palette[colorIndex];
  
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='50' fill='${encodeURIComponent(bg)}'/%3E%3Ctext x='50' y='64' font-family='sans-serif' font-size='42' font-weight='800' fill='${encodeURIComponent(text)}' text-anchor='middle'%3E${initial}%3C/text%3E%3C/svg%3E`;
};

export const fallbackUsers = [
  {
    _id: 'user_preetam_vidrohi',
    id: 'user_preetam_vidrohi',
    uid: 'superadmin_preetam_vidrohi',
    name: 'Preetam Vidrohi',
    username: 'preetam',
    email: 'vipno1official@gmail.com',
    role: 'superadmin',
    badge_type: 'verified',
    avatar_url: '/seenly-logo.png',
    bio: 'Founder & Architect of Seenly Social | Privacy-first creator network 🚀',
    followers_count: 12500,
    following_count: 320,
    posts_count: 48
  },
  {
    _id: 'user_seenly_official',
    id: 'user_seenly_official',
    uid: 'seenly_official_bot',
    name: 'Seenly Official',
    username: 'seenly',
    email: 'support@seenly.social',
    role: 'official',
    badge_type: 'official',
    avatar_url: '/seenly-logo.png',
    bio: 'Official Seenly Social updates, trending dance highlights & E2EE security notices.',
    followers_count: 85000,
    following_count: 12,
    posts_count: 120
  },
  {
    _id: 'user_aarav_beats',
    id: 'user_aarav_beats',
    name: 'Aarav Beats',
    username: 'aarav_beats',
    role: 'creator',
    badge_type: 'creator',
    avatar_url: generateOfflineAvatar('Aarav Beats'),
    bio: 'Music producer & remix artist | Bollywood & Lo-Fi creator 🎧',
    followers_count: 18400,
    following_count: 140,
    posts_count: 32
  },
  {
    _id: 'user_dance_crew_delhi',
    id: 'user_dance_crew_delhi',
    name: 'Delhi Dance Squad',
    username: 'delhidance',
    role: 'creator',
    badge_type: 'creator',
    avatar_url: generateOfflineAvatar('Delhi Dance Squad'),
    bio: 'Urban Choreography & Hip-Hop Battles 🔥 | Seenly 24H Trending Crew',
    followers_count: 34200,
    following_count: 85,
    posts_count: 64
  }
];

export const fallbackStatuses = [
  {
    id: 'status_1',
    _id: 'status_1',
    creator_name: 'Preetam Vidrohi',
    creator_handle: 'preetam',
    creator_avatar: '/seenly-logo.png',
    caption: 'Welcome to Seenly Social! End-to-end encrypted messaging & 24h trending clips 🔥',
    views: 4520,
    likes: 890,
    comments: 142,
    timestamp: new Date().toISOString(),
    isWithin24h: true,
    badge_type: 'verified',
    thumbnail: '/seenly-logo-hd.png'
  },
  {
    id: 'status_2',
    _id: 'status_2',
    creator_name: 'Delhi Dance Squad',
    creator_handle: 'delhidance',
    creator_avatar: generateOfflineAvatar('Delhi Dance Squad'),
    caption: 'New freestyle routine dropping today on Seenly Clips! #StreetDance #Velocity',
    views: 12400,
    likes: 3120,
    comments: 480,
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator',
    thumbnail: '/custom-doodle.jpg'
  },
  {
    id: 'status_3',
    _id: 'status_3',
    creator_name: 'Aarav Beats',
    creator_handle: 'aarav_beats',
    creator_avatar: generateOfflineAvatar('Aarav Beats'),
    caption: 'Viral Lo-Fi beat preview 30s. Tap music library to use in your clips 🎵',
    views: 8900,
    likes: 1840,
    comments: 210,
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator',
    thumbnail: '/dencewance-logo.jpg'
  },
  {
    id: 'status_4',
    _id: 'status_4',
    creator_name: 'Seenly Official',
    creator_handle: 'seenly',
    creator_avatar: '/seenly-logo.png',
    caption: 'Zero-knowledge encryption now active across all 1-on-1 chat channels 🛡️',
    views: 19800,
    likes: 5400,
    comments: 720,
    timestamp: new Date(Date.now() - 10800000).toISOString(),
    isWithin24h: true,
    badge_type: 'official',
    thumbnail: '/seenly-logo-hd.png'
  },
  {
    id: 'status_5',
    _id: 'status_5',
    creator_name: 'Alok Verma',
    creator_handle: 'alok',
    creator_avatar: generateOfflineAvatar('Alok Verma'),
    caption: 'Choreography showcase live now on 24H Velocity! 💃 #SeenlyCreators',
    views: 7600,
    likes: 1420,
    comments: 180,
    timestamp: new Date(Date.now() - 14400000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator',
    thumbnail: '/seenly-logo.png'
  },
  {
    id: 'status_6',
    _id: 'status_6',
    creator_name: 'Preetam Yadav',
    creator_handle: 'preetam638863',
    creator_avatar: '/seenly-logo.png',
    caption: 'TRENDING POST 📯 #CUTE #SeenlyCommunity',
    views: 14200,
    likes: 2890,
    comments: 310,
    timestamp: new Date(Date.now() - 18000000).toISOString(),
    isWithin24h: true,
    badge_type: 'verified',
    thumbnail: '/seenly-logo-hd.png'
  },
  {
    id: 'status_7',
    _id: 'status_7',
    creator_name: 'Nature Birds',
    creator_handle: 'naturebirds',
    creator_avatar: generateOfflineAvatar('Nature Birds'),
    caption: 'Peaceful morning ambience with zero tracking 🕊️',
    views: 5200,
    likes: 980,
    comments: 75,
    timestamp: new Date(Date.now() - 21600000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator',
    thumbnail: '/custom-doodle.jpg'
  },
  {
    id: 'status_8',
    _id: 'status_8',
    creator_name: 'Seenly Team',
    creator_handle: 'seenly',
    creator_avatar: '/seenly-logo.png',
    caption: 'High-speed audio scrubbing & regional music selector is now live!',
    views: 22100,
    likes: 6700,
    comments: 890,
    timestamp: new Date(Date.now() - 25200000).toISOString(),
    isWithin24h: true,
    badge_type: 'official',
    thumbnail: '/seenly-logo-hd.png'
  }
];

export const fallbackReels = [
  {
    id: 'reel_1',
    _id: 'reel_1',
    creator_name: 'Preetam Vidrohi',
    creator_handle: 'preetam',
    creator_avatar: '/seenly-logo.png',
    caption: 'Seenly Social v1.0 Architecture walkthrough! PWA + Capacitor 8 + E2EE messaging ✨ #Seenly #OpenSource',
    video_url: '/tiny_real_test.mp4',
    thumbnail: '/seenly-logo-hd.png',
    views: 15400,
    likes: 3820,
    comments: 295,
    shares: 410,
    sound_title: 'Original Audio - Preetam Vidrohi',
    created_at: new Date().toISOString(),
    isWithin24h: true,
    badge_type: 'verified'
  },
  {
    id: 'reel_2',
    _id: 'reel_2',
    creator_name: 'Delhi Dance Squad',
    creator_handle: 'delhidance',
    creator_avatar: generateOfflineAvatar('Delhi Dance Squad'),
    caption: 'Trending 24H Velocity Routine #HipHop #Choreography #Dance',
    video_url: '/tiny_real_test.mp4',
    thumbnail: '/seenly-logo.png',
    views: 24800,
    likes: 6100,
    comments: 540,
    shares: 890,
    sound_title: 'Bass Drop Anthem 2026',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator'
  },
  {
    id: 'reel_3',
    _id: 'reel_3',
    creator_name: 'Aarav Beats',
    creator_handle: 'aarav_beats',
    creator_avatar: generateOfflineAvatar('Aarav Beats'),
    caption: 'Monsoon Chill Remix 🌧️ Tap audio to make your own clip! #LoFi #Remix',
    video_url: '/tiny_real_test.mp4',
    thumbnail: '/seenly-logo.png',
    views: 18200,
    likes: 4210,
    comments: 310,
    shares: 490,
    sound_title: 'Monsoon Chill 30s Loop',
    created_at: new Date(Date.now() - 14400000).toISOString(),
    isWithin24h: true,
    badge_type: 'creator'
  }
];

export const fallbackFeed = [
  {
    id: 'post_1',
    _id: 'post_1',
    author_id: 'user_preetam_vidrohi',
    author_name: 'Preetam Yadav',
    author_handle: 'preetam638863',
    author_avatar: '/seenly-logo.png',
    badge_type: 'verified',
    title: 'TRENDING POST 📯',
    excerpt: 'TRENDING POST 📯 #CUTE #SeenlyCommunity',
    content: 'TRENDING POST 📯\n\nWelcome to Seenly Social! Built with privacy at its core, short-form clips with 24-hour velocity, and zero-knowledge E2EE messaging. All your data stays protected under your control.',
    category: 'Announcements',
    tags: ['CUTE', 'Seenly', 'PrivacyFirst', 'OpenSource'],
    image_url: '/custom-doodle.jpg',
    cover_image_url: '/custom-doodle.jpg',
    likes: 542,
    comments: 89,
    shares: 44,
    published_at: '2026-08-05T12:00:00Z',
    created_at: '2026-08-05T12:00:00Z'
  },
  {
    id: 'post_2',
    _id: 'post_2',
    author_id: 'user_seenly_official',
    author_name: 'Preetam Yadav',
    author_handle: 'seenly',
    author_avatar: '/seenly-logo.png',
    badge_type: 'verified',
    title: 'NEET PAPER LEAK PROTEST AGAINST GOV BY BRAVE GIRL.',
    excerpt: 'NEET PAPER LEAK PROTEST AGAINST GOV BY BRAVE GIRL.',
    content: 'NEET PAPER LEAK PROTEST AGAINST GOV BY BRAVE GIRL.\n\nDemanding justice and full transparency. Zero restrictions on creator voices.',
    category: 'Trends',
    tags: ['Trending', '24HVelocity', 'Clips', 'Creators'],
    image_url: '/dencewance-logo.jpg',
    cover_image_url: '/dencewance-logo.jpg',
    likes: 1280,
    comments: 215,
    shares: 130,
    published_at: '2026-07-23T10:00:00Z',
    created_at: '2026-07-23T10:00:00Z'
  },
  {
    id: 'post_3',
    _id: 'post_3',
    author_id: 'user_seenly_official_2',
    author_name: 'Preetam Yadav',
    author_handle: 'seenly',
    author_avatar: '/seenly-logo.png',
    badge_type: 'verified',
    title: 'Freedom of Speech & E2EE Privacy',
    excerpt: 'This Open source plateform for freedom of speech no any restriction no data sharing any authority',
    content: 'This Open source plateform for freedom of speech no any restriction no data sharing any authority.\n\nAll cryptographic keys are derived locally in your browser with zero server knowledge.',
    category: 'Privacy',
    tags: ['OpenSource', 'PrivacyFirst', 'WebCrypto'],
    image_url: '/seenly-logo-hd.png',
    cover_image_url: '/seenly-logo-hd.png',
    likes: 890,
    comments: 94,
    shares: 62,
    published_at: '2026-07-22T08:00:00Z',
    created_at: '2026-07-22T08:00:00Z'
  },
  {
    id: 'post_4',
    _id: 'post_4',
    author_id: 'user_aarav_beats',
    author_name: 'Aarav Beats',
    author_handle: 'aarav_beats',
    author_avatar: generateOfflineAvatar('Aarav Beats'),
    badge_type: 'creator',
    title: 'Explore Regional & Bollywood Sounds in Music Library',
    excerpt: 'Browse millions of trending tracks across Bollywood, Bhojpuri, Punjabi, and viral remix categories directly in your creator studio.',
    content: 'Browse millions of trending tracks across Bollywood, Bhojpuri, Punjabi, and viral remix categories directly in your creator studio. Tap the music icon in the header to select audio.',
    category: 'Music',
    tags: ['MusicLibrary', 'Bollywood', 'Bhojpuri', 'Punjabi'],
    image_url: '/custom-doodle.jpg',
    cover_image_url: '/custom-doodle.jpg',
    likes: 890,
    comments: 94,
    shares: 62,
    published_at: new Date(Date.now() - 7200000).toISOString(),
    created_at: new Date(Date.now() - 7200000).toISOString()
  }
];
