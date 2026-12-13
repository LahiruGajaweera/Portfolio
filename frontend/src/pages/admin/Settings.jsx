import { useEffect, useState } from 'react';
import { getSettings } from '../../api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  // Account security state
  const [accountEmail, setAccountEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountStatus, setAccountStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    getSettings().then(setSettings).catch(console.error);
    fetch(`${API_URL}/api/me`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (me?.email) setAccountEmail(me.email);
      })
      .catch(console.error);
  }, []);

  const updateField = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    try {
      const res = await fetch(`${API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(settings)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus({ type: 'success', text: 'Settings saved successfully!' });
      } else {
        setStatus({ type: 'error', text: data.error || 'Failed to save settings.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCv(true);
    setStatus({ type: '', text: '' });

    const formData = new FormData();
    formData.append('cv', file);

    try {
      const res = await fetch(`${API_URL}/api/settings/cv`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.cv_url) {
        updateField('cv_url', data.cv_url);
        setStatus({ type: 'success', text: 'CV uploaded and saved!' });
      } else {
        setStatus({ type: 'error', text: data.error || 'Failed to upload CV.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while uploading CV.' });
    } finally {
      setUploadingCv(false);
    }
  };

  if (!settings) return <p className="text-muted">Loading settings...</p>;

  const cvPreviewHref = settings.cv_url
    ? settings.cv_url.startsWith('/')
      ? `${API_URL}${settings.cv_url}`
      : settings.cv_url
    : null;

  const inputClass =
    'w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent transition-colors';
  const labelClass = 'block text-xs text-muted uppercase tracking-wider mb-1.5';

  return (
    <div className="w-full pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-accent">Site Settings</h2>
          <p className="text-xs text-muted mt-1">
            Configure your active theme, profile details, social links, and CV.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Theme & Metadata */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-green border-b border-border pb-3">
            Theme &amp; Metadata
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Active Theme</label>
              <select
                value={settings.active_theme || 'terminal'}
                onChange={(e) => updateField('active_theme', e.target.value)}
                className={inputClass}
              >
                <option value="terminal">Terminal</option>
                <option value="brutalist">Brutalist</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Site Title (Browser Tab)</label>
              <input
                required
                value={settings.site_title || ''}
                onChange={(e) => updateField('site_title', e.target.value)}
                placeholder="Lahiru Gajaweera — Software Developer"
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Meta Description</label>
            <input
              value={settings.meta_description || ''}
              onChange={(e) => updateField('meta_description', e.target.value)}
              placeholder="Short summary for search engines & previews"
              className={inputClass}
            />
          </div>
        </div>

        {/* Profile & Hero */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-green border-b border-border pb-3">
            Profile &amp; Hero Content
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Owner Name</label>
              <input
                required
                value={settings.owner_name || ''}
                onChange={(e) => updateField('owner_name', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Role Title</label>
              <input
                required
                value={settings.role_title || ''}
                onChange={(e) => updateField('role_title', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Hero Headline</label>
            <input
              required
              value={settings.hero_headline || ''}
              onChange={(e) => updateField('hero_headline', e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Hero Subline</label>
            <textarea
              required
              value={settings.hero_subline || ''}
              onChange={(e) => updateField('hero_subline', e.target.value)}
              className={`${inputClass} h-20 resize-y`}
            />
          </div>

          <div>
            <label className={labelClass}>Bio (Admin Overview &amp; About)</label>
            <textarea
              value={settings.bio || ''}
              onChange={(e) => updateField('bio', e.target.value)}
              placeholder="Tell visitors about your background, interests, and goals..."
              className={`${inputClass} h-24 resize-y`}
            />
          </div>
        </div>

        {/* Education & Location */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-green border-b border-border pb-3">
            Education &amp; Location
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>University</label>
              <input
                value={settings.university || ''}
                onChange={(e) => updateField('university', e.target.value)}
                placeholder="Uva Wellassa University"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Degree</label>
              <input
                value={settings.degree || ''}
                onChange={(e) => updateField('degree', e.target.value)}
                placeholder="BSc (Hons) ..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Location</label>
              <input
                value={settings.location || ''}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="Sri Lanka"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Contact & Social Links */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-green border-b border-border pb-3">
            Contact &amp; Social Links
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Public Email</label>
              <input
                type="email"
                required
                value={settings.email || ''}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>GitHub URL</label>
              <input
                type="url"
                value={settings.github_url || ''}
                onChange={(e) => updateField('github_url', e.target.value)}
                placeholder="https://github.com/LahiruGajaweera"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>LinkedIn URL</label>
              <input
                type="url"
                value={settings.linkedin_url || ''}
                onChange={(e) => updateField('linkedin_url', e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Resume / CV */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h3 className="text-base font-bold text-green">Resume / CV</h3>
            {cvPreviewHref && (
              <a
                href={cvPreviewHref}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-accent hover:underline"
              >
                Preview Current CV ↗
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className={labelClass}>CV URL (or upload PDF below)</label>
              <input
                value={settings.cv_url || ''}
                onChange={(e) => updateField('cv_url', e.target.value)}
                placeholder="https://... or /uploads/resume.pdf"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Upload CV File (PDF)</label>
              <label className="flex items-center justify-center gap-2 w-full bg-surface border border-dashed border-accent/50 rounded-lg p-2.5 text-sm text-accent font-semibold hover:bg-accent/10 cursor-pointer transition-colors">
                <span>{uploadingCv ? 'Uploading CV...' : 'Choose PDF to Upload'}</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={handleCvUpload}
                  disabled={uploadingCv}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Status & Submit */}
        {status.text && (
          <div
            role="status"
            className={`text-xs px-4 py-3 rounded-lg border ${
              status.type === 'success'
                ? 'bg-green/10 border-green/40 text-green'
                : 'bg-red/10 border-red/40 text-red'
            }`}
          >
            {status.type === 'success' ? '✓ ' : '✗ '}
            {status.text}
          </div>
        )}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="bg-accent text-bg font-bold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Account Security Form */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setAccountStatus({ type: '', text: '' });
          if (newPassword && newPassword !== confirmPassword) {
            setAccountStatus({ type: 'error', text: 'New passwords do not match.' });
            return;
          }
          setSavingAccount(true);
          try {
            const res = await fetch(`${API_URL}/api/account`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                current_password: currentPassword,
                new_email: accountEmail,
                new_password: newPassword
              })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
              setAccountStatus({ type: 'success', text: 'Admin account credentials updated!' });
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
            } else {
              setAccountStatus({ type: 'error', text: data.error || 'Failed to update account.' });
            }
          } catch {
            setAccountStatus({ type: 'error', text: 'Network error while updating account.' });
          } finally {
            setSavingAccount(false);
          }
        }}
        className="mt-10 bg-card border border-border rounded-xl p-6 space-y-4"
      >
        <div className="border-b border-border pb-3">
          <h3 className="text-base font-bold text-yellow">Account Security (Admin Login)</h3>
          <p className="text-xs text-muted mt-1">
            Change your admin login email or password. Enter your current password to confirm.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Admin Login Email</label>
            <input
              type="email"
              required
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Current Password</label>
            <input
              type="password"
              required
              placeholder="Required to save changes"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>New Password (Optional)</label>
            <input
              type="password"
              minLength={6}
              placeholder="Min 6 characters (leave blank to keep current)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Confirm New Password</label>
            <input
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {accountStatus.text && (
          <div
            role="status"
            className={`text-xs px-4 py-3 rounded-lg border ${
              accountStatus.type === 'success'
                ? 'bg-green/10 border-green/40 text-green'
                : 'bg-red/10 border-red/40 text-red'
            }`}
          >
            {accountStatus.type === 'success' ? '✓ ' : '✗ '}
            {accountStatus.text}
          </div>
        )}

        <button
          type="submit"
          disabled={savingAccount}
          className="bg-surface border border-yellow/60 text-yellow font-bold px-6 py-2.5 rounded-lg hover:bg-yellow hover:text-bg transition-colors disabled:opacity-60 text-sm"
        >
          {savingAccount ? 'Updating...' : 'Update Account Credentials'}
        </button>
      </form>
    </div>
  );
}
