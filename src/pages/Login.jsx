import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import { useAuth } from '../context/AuthContext.jsx';

function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [status, setStatus] = useState({ submitting: false, error: '' });
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const handleAuth = async (e) => {
    e.preventDefault();
    setStatus({ submitting: true, error: '' });
    try {
      if (isSignUp) {
        if (!username.trim()) {
          throw new Error('Username is required to sign up');
        }
        await register(username.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate('/');
    } catch (error) {
      setStatus({ submitting: false, error: error.message || 'Unable to authenticate' });
      return;
    }
    setStatus({ submitting: false, error: '' });
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="18" fill="#3B82F6" />
              <path d="M20 10 L28 30 L12 30 Z" fill="white" />
            </svg>
          </div>
          <h1>Crashout!</h1>
          <p>{isSignUp ? 'Create an account to start playing.' : 'Welcome back! Please login to your account.'}</p>
        </div>

        <form onSubmit={handleAuth}>
          {isSignUp && (
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label>{isSignUp ? 'Email' : 'Email or Username'}</label>
            <input
              type={isSignUp ? 'email' : 'text'}
              placeholder={isSignUp ? 'Enter your email' : 'Enter your email or username'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="form-options">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            <a href="#" className="forgot-password">Forgot password?</a>
          </div>

          {status.error && <div className="form-error">{status.error}</div>}

          <button type="submit" className="btn-primary" disabled={status.submitting}>
            {status.submitting ? 'Please wait...' : isSignUp ? 'Create Account' : 'Login'}
          </button>

          <div className="divider">Or continue with</div>

          <div className="oauth-buttons">
            <button
              type="button"
              className="btn-oauth"
              disabled
            >
              Google (coming soon)
            </button>
            <button
              type="button"
              className="btn-oauth"
              disabled
            >
              Discord (coming soon)
            </button>
          </div>

          <div className="signup-link">
            {isSignUp ? (
              <>Already have an account?{' '}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsSignUp(false);
                  }}
                >
                  Login
                </a>
              </>
            ) : (
              <>Don't have an account?{' '}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsSignUp(true);
                  }}
                >
                  Sign up
                </a>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;
