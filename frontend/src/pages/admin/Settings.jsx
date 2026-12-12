import { useEffect, useState } from 'react';
import { getSettings } from '../../api';

const API_URL = 'http://localhost:8000';

export default function Settings() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(settings)
    });
    if (res.ok) alert("Settings Saved!");
  };

  if (!settings) return <p className="text-muted">Loading...</p>;

  return (
    <div>
      <h2 className="text-2xl font-bold text-accent mb-6">Site Settings</h2>
      <div className="bg-card border border-border p-6 rounded-lg max-w-2xl">
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="text-sm text-muted">Active Theme</label>
          <select value={settings.active_theme} onChange={e => setSettings({...settings, active_theme: e.target.value})} className="bg-surface border border-border rounded p-2 text-text">
            <option value="terminal">Terminal</option>
            <option value="brutalist">Brutalist</option>
          </select>

          <label className="text-sm text-muted mt-2">Owner Name</label>
          <input value={settings.owner_name} onChange={e => setSettings({...settings, owner_name: e.target.value})} className="bg-surface border border-border rounded p-2 text-text" />
          
          <label className="text-sm text-muted mt-2">Role Title</label>
          <input value={settings.role_title} onChange={e => setSettings({...settings, role_title: e.target.value})} className="bg-surface border border-border rounded p-2 text-text" />
          
          <label className="text-sm text-muted mt-2">Hero Subline</label>
          <textarea value={settings.hero_subline} onChange={e => setSettings({...settings, hero_subline: e.target.value})} className="bg-surface border border-border rounded p-2 text-text h-24" />
          
          <button type="submit" className="bg-accent text-bg font-bold px-6 py-2 rounded mt-4 self-start">Save Settings</button>
        </form>
      </div>
    </div>
  );
}