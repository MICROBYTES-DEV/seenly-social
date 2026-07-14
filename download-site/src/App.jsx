import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import { Shield } from 'lucide-react';

function App() {
  return (
    <Router>
      <div className="app-container">
        {/* Navigation */}
        <nav className="glass-nav" style={{ position: 'sticky', top: 0, zIndex: 50, padding: '1rem 2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto' }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
              <div style={{ width: 36, height: 36, background: 'var(--primary-color)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={20} color="white" />
              </div>
              Seenly
            </Link>
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem' }}>
              <Link to="/privacy">Privacy</Link>
              <Link to="/terms">Terms</Link>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main style={{ minHeight: 'calc(100vh - 160px)' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="glass-nav" style={{ padding: '2rem', marginTop: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <p>© {new Date().getFullYear()} Seenly App. All rights reserved.</p>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
              <Link to="/privacy">Privacy Policy (App & Web)</Link>
              <Link to="/terms">Terms of Service</Link>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
