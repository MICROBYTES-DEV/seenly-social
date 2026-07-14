import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import React, { useState, useEffect, useRef } from 'react';
import Home from './pages/Home';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import DevUpload from './pages/DevUpload';
import Login from './pages/Login';

// Auth Guard Component
const ProtectedRoute = ({ children }) => {
  const isAuth = localStorage.getItem('dev_auth') === 'true';
  return isAuth ? children : <Navigate to="/" replace />;
};

function AppContent() {
  const navigate = useNavigate();
  const [tapCount, setTapCount] = useState(0);
  const keyBuffer = useRef('');
  const hiddenInputRef = useRef(null);

  useEffect(() => {
    // Secret 6388 Keyboard Trigger
    const handleKeyDown = (e) => {
      // Only track numbers to prevent huge buffer
      if (/[0-9]/.test(e.key)) {
        keyBuffer.current += e.key;
        if (keyBuffer.current.length > 4) {
          keyBuffer.current = keyBuffer.current.slice(-4);
        }
        if (keyBuffer.current === '6388') {
          keyBuffer.current = '';
          if (hiddenInputRef.current) hiddenInputRef.current.blur();
          navigate('/dev/login');
        }
      } else {
        keyBuffer.current = ''; // Reset on non-number
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  // Secret Logo Click to bring up keyboard on mobile
  const handleLogoTap = (e) => {
    e.preventDefault();
    if (hiddenInputRef.current) {
      hiddenInputRef.current.focus();
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <nav className="glass-nav" style={{ padding: '1rem 2rem', position: 'sticky', top: 0, zIndex: 50 }}>
        {/* Hidden input for mobile keyboard trigger */}
        <input 
          ref={hiddenInputRef} 
          type="number" 
          style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: '1px', height: '1px', left: '-9999px' }} 
        />
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          
          {/* Logo with Secret Tap logic */}
          <Link 
            to="/" 
            onClick={handleLogoTap}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 'bold', fontSize: '1.25rem', userSelect: 'none' }}
          >
            <img
              src="/logo.png"
              alt="Seenly"
              style={{ width: 36, height: 36, borderRadius: '25%', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }}
            />
            Seenly
          </Link>

          <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem' }}>
            <Link to="/privacy" style={{ color: 'var(--text-muted)' }}>Privacy</Link>
            <Link to="/terms" style={{ color: 'var(--text-muted)' }}>Terms</Link>
          </div>
        </div>
      </nav>

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/dev/login" element={<Login />} />
          <Route 
            path="/dev/upload" 
            element={
              <ProtectedRoute>
                <DevUpload />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </main>

      <footer style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', borderTop: '1px solid var(--glass-border)', marginTop: 'auto' }}>
        <p>&copy; {new Date().getFullYear()} Seenly. All rights reserved.</p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
