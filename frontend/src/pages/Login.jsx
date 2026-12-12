import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';

export default function Login() {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await login(email, password);
      if (res.ok) {
        navigate('/admin');
      } else {
        setError(res.error || 'Login failed');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center font-mono">
      <div className="bg-card border border-border p-8 rounded-lg w-full max-w-md">
        <h2 className="text-accent text-2xl font-bold mb-6">Admin Login</h2>
        {error && <div className="bg-red/20 text-red border border-red p-3 rounded mb-4 text-sm">{error}</div>}
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-muted text-sm mb-1">Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-surface border border-border rounded p-2 text-text focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-muted text-sm mb-1">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-surface border border-border rounded p-2 text-text focus:outline-none focus:border-accent"
            />
          </div>
          <button type="submit" className="bg-accent text-bg font-bold py-2 rounded mt-2 hover:bg-[#67E8F9] transition-colors">
            $ ./login
          </button>
        </form>
      </div>
    </div>
  );
}