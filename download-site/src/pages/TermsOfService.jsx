import React from 'react';
import { Scale } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1.5rem' }}>
      <div className="glass-panel" style={{ padding: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <Scale size={40} color="var(--primary-color)" />
          <h1 style={{ fontSize: '2.5rem', background: 'none', WebkitTextFillColor: 'initial', color: 'white' }}>Terms of Service</h1>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', color: 'var(--text-muted)', lineHeight: '1.8' }}>
          <p><strong>Last Updated:</strong> July 2026</p>
          
          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>1. Agreement to Terms</h2>
            <p>By downloading the Seenly APK or accessing this website, you agree to be bound by these Terms of Service. If you disagree with any part of the terms, you do not have permission to access the Service.</p>
          </section>

          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>2. Use License (APK)</h2>
            <p>Permission is granted to temporarily download one copy of the Seenly app for personal, non-commercial viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:</p>
            <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
              <li>modify or copy the materials;</li>
              <li>use the materials for any commercial purpose;</li>
              <li>attempt to decompile or reverse engineer any software contained in the APK;</li>
            </ul>
          </section>

          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>3. User Generated Content</h2>
            <p>Our Service allows you to post, link, store, share and otherwise make available certain information, text, graphics, videos, or other material. You are responsible for the Content that you post to the Service, including its legality, reliability, and appropriateness.</p>
          </section>
          
          <section>
            <h2 style={{ color: 'white', marginBottom: '1rem', fontSize: '1.5rem' }}>4. Disclaimer</h2>
            <p>The materials on the Seenly website and within the APK are provided on an 'as is' basis. We make no warranties, expressed or implied, and hereby disclaim and negate all other warranties including, without limitation, implied warranties or conditions of merchantability.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
