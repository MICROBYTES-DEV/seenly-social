import React, { useState } from 'react';
import { Shield, ArrowRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const validEmail = import.meta.env.VITE_ADMIN_EMAIL;
      const validPassword = import.meta.env.VITE_ADMIN_PASSWORD;

      if (validPassword && email === validEmail && password === validPassword) {
        localStorage.setItem('dev_auth', 'true');
        navigate('/dev/upload');
      } else {
        setError('Access Denied. Invalid credentials.');
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div className="login-container">
      <div className="login-box fade-in">
        <button 
          onClick={() => navigate('/')} 
          className="login-close-btn"
          title="Return to site"
        >
          <X size={18} />
        </button>
        
        <div className="login-header">
          <div className="shield-icon">
            <Shield size={24} />
          </div>
          <h2>System Access</h2>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-group">
            <input 
              type="email" 
              placeholder="Identification" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="leather-input"
              required
            />
          </div>
          <div className="input-group">
            <input 
              type="password" 
              placeholder="Passcode" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="leather-input"
              required
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="leather-btn" disabled={loading}>
            <span>{loading ? 'Authenticating...' : 'Enter System'}</span>
            <ArrowRight size={18} className={loading ? "spin" : ""} />
          </button>
        </form>
      </div>
    </div>
  );
}
