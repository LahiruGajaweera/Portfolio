import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../api';
import Form from '../components/Form';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        navigate('/admin');
      } else {
        setError(data.error || 'Invalid email or password');
      }
    } catch {
      setError('Network error. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4 font-mono">
      <div className="bg-card border border-border p-6 sm:p-8 rounded-xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs text-muted mb-1">
              <span className="text-green">$</span> sudo auth --admin
            </p>
            <h2 className="text-accent text-2xl font-bold">Admin Login</h2>
          </div>
          <Link to="/" className="text-xs text-muted hover:text-accent transition-colors">
            ← Public Site
          </Link>
        </div>

        {error && (
          <div role="alert" className="bg-red/15 text-red border border-red/40 p-3 rounded-lg mb-4 text-xs">
            ✗ {error}
          </div>
        )}

        <Form onSubmit={handleSubmit} onInvalid={setError} className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className="block text-muted text-xs uppercase tracking-wider mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-muted text-xs uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-accent text-bg font-bold py-2.5 rounded-lg mt-2 hover:bg-[#67E8F9] transition-colors disabled:opacity-60"
          >
            {loading ? 'authenticating...' : '$ ./login'}
          </button>
        </Form>
      </div>
    </div>
  );
}
