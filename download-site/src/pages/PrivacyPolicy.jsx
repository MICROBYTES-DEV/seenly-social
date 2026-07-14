import React from 'react';
import { ShieldAlert, BookOpen } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1.5rem' }}>
      <div className="glass-panel" style={{ padding: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <ShieldAlert size={40} color="var(--primary-color)" />
          <h1 style={{ fontSize: '2.5rem', background: 'none', WebkitTextFillColor: 'initial', color: 'white' }}>Privacy Policy</h1>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', color: 'var(--text-muted)', lineHeight: '1.8' }}>
          <p><strong>Last Updated:</strong> July 2026</p>
          
          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>1. Introduction</h2>
            <p>Welcome to Seenly. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you as to how we look after your personal data when you visit our website (regardless of where you visit it from) or use our Android APK application.</p>
          </section>

          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>2. Data Collection (APK Application)</h2>
            <p>When you use the Seenly Android APK, we may collect the following data:</p>
            <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
              <li><strong>Account Information:</strong> Profile details, email, and authentication data via our secure Appwrite backend.</li>
              <li><strong>Media & Content:</strong> Videos and clips you choose to upload to the platform.</li>
              <li><strong>Device Information:</strong> Basic analytics regarding device performance to optimize hardware rendering and smooth scrolling.</li>
            </ul>
          </section>

          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>3. Website Usage</h2>
            <p>On this download portal, we track basic anonymous metrics to count download numbers. If you submit a feedback form, we collect the email address provided solely to respond to your queries or feature requests.</p>
          </section>
          
          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>4. Data Security</h2>
            <p>We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way. All video streams and data transactions are encrypted.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
