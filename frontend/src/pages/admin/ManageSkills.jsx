import { useEffect, useMemo, useState } from 'react';
import { getSkills } from '../../api';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL } from '../../utils/site';

const PRESET_CATEGORIES = ['Languages', 'Frontend', 'Backend', 'Database', 'Tools', 'DevOps'];

export default function ManageSkills() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Languages');
  const [name, setName] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [postToTimeline, setPostToTimeline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const loadSkills = async () => {
    try {
      const data = await getSkills();
      setSkills(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load skills.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    setName('');
    setDisplayOrder('0');
    setPostToTimeline(true);
  };

  const openModal = (initialCategory = 'Languages') => {
    setCategory(initialCategory);
    setName('');
    setDisplayOrder('0');
    setPostToTimeline(true);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });
    try {
      const res = await fetch(`${API_URL}/api/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          category,
          name,
          display_order: Number(displayOrder) || 0,
          post_to_timeline: postToTimeline
        })
      });
      if (res.ok) {
        const addedName = name.trim();
        const addedCategory = category.trim();
        closeModal();
        await loadSkills();
        setStatus({ type: 'success', text: `Added "${addedName}" to ${addedCategory}.` });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to add skill.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while adding skill.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, skillName) => {
    if (!window.confirm(`Remove "${skillName}"?`)) return;
    setStatus({ type: '', text: '' });
    const res = await fetch(`${API_URL}/api/skills/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (res.ok) {
      await loadSkills();
      setStatus({ type: 'success', text: `Removed "${skillName}".` });
    } else {
      setStatus({ type: 'error', text: 'Failed to remove skill.' });
    }
  };

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.category?.toLowerCase().includes(q)
    );
  }, [skills, search]);

  const grouped = useMemo(() => {
    return filteredSkills.reduce((acc, skill) => {
      if (!acc[skill.category]) acc[skill.category] = [];
      acc[skill.category].push(skill);
      return acc;
    }, {});
  }, [filteredSkills]);

  const allCategoryCount = useMemo(() => {
    return new Set(skills.map((s) => s.category)).size;
  }, [skills]);

  const existingCategories = useMemo(() => {
    return Array.from(new Set([...PRESET_CATEGORIES, ...skills.map((s) => s.category)]));
  }, [skills]);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Manage Skills</h2>
          <p className="text-xs text-muted mt-1">
            Total skills: <span className="text-green font-bold">{skills.length}</span> across{' '}
            <span className="text-accent font-bold">{allCategoryCount}</span> categories
          </p>
        </div>

        <button
          type="button"
          onClick={() => openModal(existingCategories[0] || 'Languages')}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add New Skill
        </button>
      </div>

      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />

      {/* Centered Add Skill Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={closeModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="skill-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm flex items-center justify-between gap-3 px-6 py-4 border-b border-border">
              <div>
                <h3 id="skill-modal-title" className="text-lg font-bold text-green">
                  Add New Skill
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  Choose a category or type a new one. Press Esc or ✕ to close.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="px-2.5 py-1 rounded border border-border text-xs text-muted hover:text-text hover:border-accent transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Compact 2-Column Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Category <span className="text-red">*</span>
                  </label>
                  <input
                    required
                    list="skill-categories"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g., Frontend"
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                  <datalist id="skill-categories">
                    {existingCategories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                  Skill Name <span className="text-red">*</span>
                </label>
                <input
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Docker, TypeScript, Redis"
                  className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                />
              </div>

              <label className="flex items-center gap-3 bg-surface border border-border p-3 rounded-lg cursor-pointer hover:border-accent/50 transition-colors">
                <input
                  type="checkbox"
                  checked={postToTimeline}
                  onChange={(e) => setPostToTimeline(e.target.checked)}
                  className="w-4 h-4 accent-[#22D3EE] shrink-0"
                />
                <span className="text-xs text-text">
                  Also post &quot;Learned {name.trim() || 'skill'}&quot; to Journey Timeline
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-text hover:border-accent/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-accent text-bg font-bold px-6 py-2 rounded-lg text-sm hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Adding...' : 'Save Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search skills by name or category..."
          className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        <span className="text-xs text-muted">
          Showing {filteredSkills.length} of {skills.length}
        </span>
      </div>

      {/* Grouped Skills View */}
      {loading ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
          Loading skills...
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
          {search ? 'No skills match your search.' : 'No skills added yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3 mb-4">
                <h3 className="text-sm font-bold text-accent uppercase tracking-wider">
                  <span className="text-green mr-1.5">$</span>
                  {cat}
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">{items.length}</span>
                  <button
                    type="button"
                    onClick={() => openModal(cat)}
                    className="text-[11px] text-accent hover:underline font-semibold"
                  >
                    + Add
                  </button>
                </div>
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
                      onClick={() => handleDelete(skill.id, skill.name)}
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
