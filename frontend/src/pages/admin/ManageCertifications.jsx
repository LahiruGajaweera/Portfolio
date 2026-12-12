import { useEffect, useState } from 'react';
import { getCertifications } from '../../api';

const API_URL = 'http://localhost:8000';

export default function ManageCertifications() {
  const [certs, setCerts] = useState([]);
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('');
  const [date, setDate] = useState('');
  const [url, setUrl] = useState('');

  const loadCerts = () => getCertifications().then(setCerts);
  useEffect(() => { loadCerts(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetch(`${API_URL}/api/certifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ title, issuer, date_earned: date, credential_url: url })
    });
    setTitle(''); setIssuer(''); setDate(''); setUrl('');
    loadCerts();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this certification?")) return;
    await fetch(`${API_URL}/api/certifications/${id}`, { method: 'DELETE', credentials: 'include' });
    loadCerts();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-accent mb-6">Manage Certifications</h2>
      <div className="bg-card border border-border p-6 rounded-lg mb-8 max-w-2xl">
        <h3 className="text-lg font-bold mb-4 text-green">Add Certification</h3>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input required placeholder="Certification Title" value={title} onChange={e => setTitle(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
          <input required placeholder="Issuer (e.g., Coursera, AWS)" value={issuer} onChange={e => setIssuer(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
          <div>
            <label className="text-xs text-muted block mb-1">Date Earned</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="bg-surface border border-border rounded p-2 text-text w-full" />
          </div>
          <input placeholder="Credential URL (optional)" value={url} onChange={e => setUrl(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
          <button type="submit" className="bg-accent text-bg font-bold px-6 py-2 rounded self-start mt-2">Save Certification</button>
        </form>
      </div>
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface border-b border-border text-muted">
            <tr><th className="p-4 font-normal">Title</th><th className="p-4 font-normal">Issuer</th><th className="p-4 font-normal">Date</th><th className="p-4 font-normal text-right">Actions</th></tr>
          </thead>
          <tbody>
            {certs.map(c => (
              <tr key={c.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                <td className="p-4 font-bold">{c.title}</td>
                <td className="p-4">{c.issuer}</td>
                <td className="p-4 text-muted">{c.date_earned ? new Date(c.date_earned).toLocaleDateString() : 'N/A'}</td>
                <td className="p-4 text-right"><button onClick={() => handleDelete(c.id)} className="text-red hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {certs.length === 0 && <p className="p-6 text-center text-muted">No certifications found.</p>}
      </div>
    </div>
  );
}