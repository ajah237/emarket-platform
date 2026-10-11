import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ onNotify }) {
  const { user, refreshProfile } = useAuth();

  // Profile fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');

  // Address fields
  const [fullName, setFullName] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Cameroon');

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAvatarUrl(user.avatarUrl || '');
      setStoreName(user.storeName || '');
      setStoreDescription(user.storeDescription || '');

      const addr = user.address || {};
      setFullName(addr.fullName || user.name || '');
      setLine1(addr.line1 || '');
      setCity(addr.city || '');
      setState(addr.state || '');
      setPostalCode(addr.postalCode || '');
      setCountry(addr.country || 'Cameroon');
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({
        name,
        phone: phone || undefined,
        avatarUrl: avatarUrl || undefined,
        storeName: user.role === 'seller' ? storeName : undefined,
        storeDescription: user.role === 'seller' ? storeDescription : undefined,
        address: {
          fullName,
          line1,
          city,
          state,
          postalCode,
          country,
          phone: phone || undefined,
        },
      });
      await refreshProfile();
      if (onNotify) onNotify('Profile details saved successfully!', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      if (onNotify) onNotify('New passwords do not match', 'error');
      return;
    }
    setChangingPass(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (onNotify) onNotify('Password changed successfully!', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>My Account Profile</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Manage your personal information, address book, store details, and account security.
      </p>

      {/* Profile & Address Form */}
      <form onSubmit={handleSaveProfile} className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Personal Information</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="form-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address (Read-only)</label>
            <input
              className="form-input"
              type="email"
              disabled
              value={user?.email || ''}
              style={{ background: 'var(--bg-subtle)' }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              className="form-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+237 600 000 000"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Account Role</label>
            <input
              className="form-input"
              disabled
              value={user?.role?.toUpperCase() || ''}
              style={{ background: 'var(--bg-subtle)', fontWeight: 600 }}
            />
          </div>
        </div>

        {user?.role === 'seller' && (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Vendor Storefront Details</h3>
            <div className="form-group">
              <label className="form-label">Store Name</label>
              <input
                className="form-input"
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Store Description</label>
              <textarea
                className="form-textarea"
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
              />
            </div>
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Default Delivery Address</h3>
          
          <div className="form-group">
            <label className="form-label">Recipient Name</label>
            <input
              className="form-input"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Address Line 1</label>
            <input
              className="form-input"
              type="text"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              placeholder="House, street, quarter"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">City</label>
              <input
                className="form-input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">State / Region</label>
              <input
                className="form-input"
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Postal / ZIP Code</label>
              <input
                className="form-input"
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                className="form-input"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
          </div>
        </div>

        <button className="btn btn-primary" type="submit" disabled={savingProfile} style={{ marginTop: '1rem' }}>
          {savingProfile ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>

      {/* Change Password Card */}
      <form onSubmit={handleChangePassword} className="card">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Change Password</h2>

        <div className="form-group">
          <label className="form-label">Current Password</label>
          <input
            className="form-input"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              className="form-input"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 chars"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              className="form-input"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
            />
          </div>
        </div>

        <button className="btn btn-secondary" type="submit" disabled={changingPass}>
          {changingPass ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
