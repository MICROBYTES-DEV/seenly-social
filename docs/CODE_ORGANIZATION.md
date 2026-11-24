# 🧭 Seenly Social — सम्पूर्ण कोड संरचना और गाइड (Code Organization Guide)

यह दस्तावेज़ **Seenly Social** के पूरे कोडबेस को सरल, साफ़ और समझने योग्य (Human-Readable) बनाने के लिए तैयार किया गया है।

---

## 📁 1. रूट डायरेक्टरी (Root Directory Overview)

| फ़ोल्डर / फ़ाइल | प्रकार | विवरण |
| :--- | :--- | :--- |
| **`src/`** | Frontend Code | मुख्य React 18 एप्लीकेशन (UI कंपोनेंट्स, पेजेस, स्टाइल्स, E2EE चैट)। |
| **`server/`** | Node.js Backend | Express + Socket.IO API सर्वर (न्यूज़, प्रोफाइल्स, एनालिटिक्स, रिले)। |
| **`go-server/`** | Go Media Engine | Golang + FFmpeg हाई-परफॉर्मेंस वीडियो कंप्रेसर और S3/R2 अपलोडर। |
| **`android/`** | Native App | Capacitor 8 आधारित Android Studio प्रोजेक्ट। |
| **`scripts/`** | Automations | बिल्ड, साइटमैप (`generate-sitemap.cjs`), और वर्ज़न जनरेटर। |
| **`public/`** | Public Assets | लोगो, फ़ेविकॉन, PWA मैनिफेस्ट, `sitemap.xml`, और रोबोट्स फाइलें। |
| **`docs/`** | Documentation | सिस्टम आर्किटेक्चर और सेटअप गाइड्स। |
| **`archive/`** | Safe Storage | पुराने पैच स्क्रिप्ट्स और नॉन-वेब बाइनरी फाइलों का सुरक्षित बैकअप। |

---

## 🧩 2. `src/` कंपोनेंट मैपिंग (Frontend Components Map)

मुख्य UI को 5 बड़े सेक्शंस में बांटा गया है:

### A. मुख्य लेआउट और नेविगेशन (Core Layout)
- **`PixelPerfectSocialApp.jsx`**: ऐप का मुख्य राउटर और कंट्रोलर। यह बॉटम नेविगेशन, टॉप हेडर, थीम और मुख्य टैब्स (`home`, `clips`, `explore`, `profile`, `messages`) को मैनेज करता है।
- **`MobileBottomNav.jsx`**: मोबाइल स्क्रीन के लिए 5-बटन वाला नेविगेशन बार (Home, Clips, Add, Explore, Profile)।
- **`DesktopSidebar.jsx`**: बड़ी स्क्रीन (PC/लैपटॉप) के लिए साइडबार नेविगेशन।

### B. क्लिप्स और रील्स अनुभव (Clips & Video Experience)
- **`AdvancedVideoPlayer.jsx`**: सुपर-फास्ट HLS/MP4 वीडियो प्लेयर (स्वाइप, ऑटो-प्ले, म्यूट/अनम्यूट, लाइक एनिमेशन)।
- **`AlgorithmTracker.jsx`**: 24-घंटे की ट्रेंडिंग वेलोसिटी स्कोर की गणना करने वाला मॉड्यूल।
- **`LikeButton.jsx`**: डबल-टैप और हार्ट एनिमेशन वाला लाइक कंट्रोल।
- **`CommentsSection.jsx`**: क्लिप्स और पोस्ट्स के नीचे कमेंट्स लिखने और पढ़ने का सेक्शन।

### C. चैट और सुरक्षा (E2EE Chat System)
- **`ChatMessenger.jsx`**: एंड-टू-एंड एनक्रिप्टेड चैट विंडो (मेसेजिंग, क्लिप्स शेयरिंग, ऑडियो नोट्स)।
- **`cryptoHelper.js`**: WebCrypto API पर आधारित **ECDH (P-256) + AES-GCM (256-bit)** एनक्रिप्शन इंजन।

### D. ऑथेंटिकेशन और प्रोफाइल (Auth & Profile)
- **`FirebaseLogin.jsx`**: फ़ोन OTP, Google OAuth, ईमेल/पासवर्ड, और लोकल सुपरएडमिन क्विक-लॉगिन।
- **`ProfileDashboard.jsx`**: क्रिएटर का प्रोफाइल (बायो, फ़ॉलोअर्स, ग्रिड व्यू और पोस्ट्स टैब)।
- **`FullScreenAvatarModal.jsx`**: हाई-रेज़ोल्यूशन प्रोफाइल फोटो (DP) व्यूअर।

### E. क्रिएटर टूल्स और एडमिन कंट्रोल (Creator & Admin Studio)
- **`MusicLibrarySelector.jsx`**: बॉलीवुड, भोजपुरी, पंजाबी और ट्रेंडिंग गानों की लाइब्रेरी।
- **`DeveloperControlPanel.jsx`**: सुपरएडमिन कंट्रोल पैनल (सिस्टम मॉनिटर, डेटाबेस हेल्थ, सेटिंग्स)।
- **`CentralManagerDashboard.jsx`**: Supabase का सेंट्रलाइज्ड एडमिन हब (हैशटैग्स मॉनिटर और यूज़र बैन गार्डियन)।

---

## ⚡ 3. डेटा फ्लो कैसे काम करता है? (Data Pipeline)

```
1. यूज़र लॉगिन:
   FirebaseLogin.jsx  ──►  Firebase Auth  ──►  Local Resilient Session  ──►  Profile Unlocked

2. वीडियो / रील्स अपलोड:
   CameraUpload.jsx   ──►  Cloudflare R2 (S3 API)  ──►  videostories Bucket  ──►  Public CDN URL

3. डेटा और प्रोफाइल सिंक:
   CentralManager.js  ──►  Supabase REST API  ──►  bpjqyonuxemikswnakki.supabase.co

4. E2EE चैट मेसेजिंग:
   ChatMessenger.jsx  ──►  cryptoHelper.js (AES-GCM)  ──►  Node/Go Relay Server  ──►  Zero-Knowledge Recipient
```

---

## 🛡️ 4. सुरक्षा और प्राइवेसी नीतियां (Security Standard)
1. **कोई सीक्रेट कीज़ कोड में नहीं**: `.env` और `server/.env` पूरी तरह गिट-इग्नोर हैं।
2. **क्लाउड स्टोरेज सेफगार्ड**: R2 के लिए केवल प्री-साइन्ड URLs और सेफ क्रेडेंशियल्स का उपयोग।
3. **क्लीन रिपॉजिटरी**: कोई भी अनवांटेड DLL या करप्टेड शेल फाइल रूट में नहीं है।
