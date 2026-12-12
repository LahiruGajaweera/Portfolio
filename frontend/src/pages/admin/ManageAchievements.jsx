import { useEffect, useState } from 'react';
import { getAchievements } from '../../api';

const API_URL = 'http://localhost:8000';

export default function ManageAchievements() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [url, setUrl] = useState('');

  const loadItems = () => getAchievements().then(setItems);
  useEffect(() => { loadItems(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetch(`${API_URL}/api/achievements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ title, description, date_earned: date, url })
    });
    setTitle(''); setDescription(''); setDate(''); setUrl('');
    loadItems();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this achievement?")) return;
    await fetch(`${API_URL}/api/achievements/${id}`, { method: 'DELETE', credentials: 'include' });
    loadItems();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-accent mb-6">Manage Achievements</h2>
      <div className="bg-card border border-border p-6 rounded-lg mb-8 max-w-2xl">
        <h3 className="text-lg font-bold mb-4 text-green">Add Achievement</h3>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input required placeholder="Achievement Title" value={title} onChange={e => setTitle(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
          <textarea required placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} className="bg-surface border border-border rounded p-2 text-text h-20" />
          <div>
            <label className="text-xs text-muted block mb-1">Date Achieved</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="bg-surface border border-border rounded p-2 text-text w-full" />
          </div>
          <input placeholder="URL (optional)" value={url} onChange={e => setUrl(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
          <button type="submit" className="bg-accent text-bg font-bold px-6 py-2 rounded self-start mt-2">Save Achievement</button>
        </form>
      </div>
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface border-b border-border text-muted">
            <tr><th className="p-4 font-normal">Title</th><th className="p-4 font-normal">Date</th><th className="p-4 font-normal text-right">Actions</th></tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                <td className="p-4 font-bold">{item.title}</td>
                <td className="p-4 text-muted">{item.date_earned ? new Date(item.date_earned).toLocaleDateString() : 'N/A'}</td>
                <td className="p-4 text-right"><button onClick={() => handleDelete(item.id)} className="text-red hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <p className="p-6 text-center text-muted">No achievements found.</p>}
      </div>
    </div>
  );
}