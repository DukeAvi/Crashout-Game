import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

function Profile() {
  const [activeTab, setActiveTab] = useState('account');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    bio: ''
  });
  const [status, setStatus] = useState({ saving: false, message: '', error: '' });
  const navigate = useNavigate();
  const { user, updateUser, refreshUser } = useAuth();

  useEffect(() => {
    const bootstrap = async () => {
      const latest = await refreshUser();
      if (!latest) {
        navigate('/login');
        return;
      }
      setFormData({
        username: latest.username || '',
        email: latest.email || '',
        bio: latest.bio || ''
      });
    };
    bootstrap();
  }, [navigate, refreshUser]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatus({ saving: true, message: '', error: '' });
    try {
      const { user: updated } = await api.put('/auth/profile', formData);
      updateUser(updated);
      setFormData({
        username: updated.username || '',
        email: updated.email || '',
        bio: updated.bio || ''
      });
      setStatus({ saving: false, message: 'Profile updated successfully!', error: '' });
    } catch (error) {
      setStatus({ saving: false, message: '', error: error.message || 'Failed to save changes' });
    }
  };

  if (!user) {
    return (
      <div className="profile-page">
        <div className="profile-card">
          <p className="profile-loading">Loading profile...</p>
        </div>
      </div>
    );
  }

  const getInitial = (name) => {
    return name ? name[0].toUpperCase() : 'P';
  };

  return (
    <div className="profile-page">
      <div className="profile-card">
        <div className="profile-header-section">
          <div className="profile-avatar">
            {getInitial(user.username)}
          </div>
          <div className="profile-info">
            <h2>{user.username}</h2>
            <p>Member since {new Date(user.createdAt || user.memberSince).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="profile-tabs">
          <button
            className={`tab-btn ${activeTab === 'account' ? 'active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            Account
          </button>
        </div>

        {activeTab === 'account' && (
          <form onSubmit={handleSave} className="profile-form">
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                placeholder="Enter your username"
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
              />
            </div>

            <div className="form-group">
              <label>Bio</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                placeholder="Tell us about yourself..."
                rows={4}
              />
            </div>
            {status.error && <div className="profile-error">{status.error}</div>}
            {status.message && <div className="profile-success">{status.message}</div>}
            <button type="submit" className="btn-save" disabled={status.saving}>
              {status.saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Profile;
