import { useState } from 'react';
import { login } from '../../api';
import Form from '../Form';

/**
 * Shown over the current admin page when the session ends, so unsaved form data is kept.
 */
export default function SessionExpired({ onLoggedIn, onLeave }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.ok) {
        onLoggedIn();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'Invalid email or password');
    } catch {
      setError('Network error. Please check your backend connection.');
    }
    setLoading(false);
  };

  const inputClass =
    'w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Form
        onInvalid={setError}
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="Log in again"
        className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl p-6 space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-accent">Session expired</h3>
          <p className="text-xs text-muted mt-1">
            Log in again to continue. Anything you typed is still here, so save it again afterwards.
          </p>
        </div>
        {error && <p role="alert" className="text-xs text-red">✗ {error}</p>}
        <input
          type="email"
          required
          autoFocus
          autoComplete="email"
          aria-label="Email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          aria-label="Password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onLeave} className="px-4 py-2 text-sm text-muted hover:text-text">
            Leave admin
          </button>
          <button
            type="submit"
            disabled={loading}
            className="bg-accent text-bg font-bold px-6 py-2 rounded-lg text-sm hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'Logging in...' : 'Log in'}
          </button>
        </div>
      </Form>
    </div>
  );
}
