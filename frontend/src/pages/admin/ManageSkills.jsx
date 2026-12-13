import { useEffect, useState } from 'react';
import { getSkills } from '../../api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const PRESET_CATEGORIES = ['Languages', 'Frontend', 'Backend', 'Database', 'Tools', 'DevOps'];

export default function ManageSkills() {
  const [skills, setSkills] = useState([]);
  const [category, setCategory] = useState('Languages');
  const [name, setName] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [saving, setSaving] = useState(false);

  const loadSkills = () => getSkills().then((data) => setSkills(Array.isArray(data) ? data : []));

  useEffect(() => {
    loadSkills();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ category, name, display_order: Number(displayOrder) || 0 })
      });
      if (res.ok) {
        setName('');
        setDisplayOrder('0');
        await loadSkills();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || 'Failed to add skill.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this skill?')) return;
    await fetch(`${API_URL}/api/skills/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    loadSkills();
  };

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  const existingCategories = Array.from(new Set([...PRESET_CATEGORIES, ...Object.keys(grouped)]));

  return (
    <div className="w-full space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-accent">Manage Skills</h2>
        <p className="text-xs text-muted mt-1">
          Total skills: <span className="text-green font-bold">{skills.length}</span> across{' '}
          <span className="text-accent font-bold">{Object.keys(grouped).length}</span> categories
        </p>
      </div>

      {/* Add Skill Form */}
      <div className="bg-card border border-border p-6 rounded-xl max-w-2xl">
        <h3 className="text-lg font-bold mb-4 text-green">Add Skill</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Category</label>
            <input
              required
              list="skill-categories"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Frontend"
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
            />
            <datalist id="skill-categories">
              {existingCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Skill Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Docker"
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Order</label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-accent text-bg font-bold px-6 py-2.5 rounded-lg text-sm hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Adding...' : '+ Add Skill'}
            </button>
          </div>
        </form>
      </div>

      {/* Grouped Skills View */}
      {Object.keys(grouped).length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
          No skills added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                <h3 className="text-sm font-bold text-accent uppercase tracking-wider">
                  <span className="text-green mr-1.5">$</span>
                  {cat}
                </h3>
                <span className="text-xs text-muted">{items.length}</span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {items.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-2 bg-surface border border-border rounded-lg px-3 py-1.5 text-xs text-text"
                  >
                    <span>{skill.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDelete(skill.id)}
                      title={`Delete ${skill.name}`}
                      className="text-muted hover:text-red font-bold transition-colors"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
