import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch, getAllSkills } from '../../api';
import Form from '../../components/Form';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import AdminModal from '../../components/admin/AdminModal';
import StatusBanner from '../../components/admin/StatusBanner';
import { inputClass, labelClass } from '../../components/admin/formStyles';
import { API_URL, SKILL_CATEGORIES, groupSkills } from '../../utils/site';

const EMPTY_STATUS = { type: '', text: '' };
const PLURALS = { project: 'projects', certification: 'certifications' };

const isUsed = (skill) => Object.keys(skill.used_in).length > 0;

// { project: 2, experience: 1 } -> "2 projects · 1 experience"
const describeUse = (usedIn) =>
  Object.entries(usedIn)
    .map(([type, count]) => `${count} ${count > 1 ? PLURALS[type] || type : type}`)
    .join(' · ');

export default function ManageSkills() {
  const confirm = useConfirm();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // the skill in the open form
  const [category, setCategory] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(EMPTY_STATUS);

  const loadSkills = async () => {
    try {
      const data = await getAllSkills();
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

  const closeModal = () => setEditing(null);

  const handleEdit = (skill) => {
    setEditing(skill);
    setCategory(skill.category);
    setDisplayOrder(String(skill.display_order ?? 0));
    setStatus(EMPTY_STATUS);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(EMPTY_STATUS);
    try {
      const res = await adminFetch(`${API_URL}/api/skills/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, display_order: Number(displayOrder) || 0 })
      });
      if (res.ok) {
        closeModal();
        await loadSkills();
        setStatus({ type: 'success', text: `Updated "${editing.name}".` });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to save skill.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving skill.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (skill) => {
    const ok = await confirm({
      title: `Remove "${skill.name}"?`,
      text: 'It is not used anywhere, so your site does not show it. You can restore it from the Recycle Bin.',
      action: 'Remove'
    });
    if (!ok) return;
    setStatus(EMPTY_STATUS);
    const res = await adminFetch(`${API_URL}/api/skills/${skill.id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      await loadSkills();
      setStatus({ type: 'success', text: `"${skill.name}" moved to the Recycle Bin.` });
    } else {
      const data = await res?.json().catch(() => ({}));
      setStatus({ type: 'error', text: data?.error || 'Failed to remove skill.' });
    }
  };

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter((s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q));
  }, [skills, search]);

  const usedSkills = filteredSkills.filter(isUsed);
  const unusedSkills = filteredSkills.filter((skill) => !isUsed(skill));
  const shownCount = skills.filter(isUsed).length;
  const categories = Array.from(new Set([...SKILL_CATEGORIES, ...skills.map((s) => s.category)]));

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-accent">Skills</h2>
        <p className="text-xs text-muted mt-1">
          <span className="text-green font-bold">{shownCount}</span> shown on your site
        </p>
      </div>

      <p className="bg-card border border-border rounded-lg px-4 py-3 text-xs text-muted leading-relaxed">
        Skills are added from your work. Write them in a{' '}
        <Link to="/admin/projects" className="text-accent hover:underline">project</Link>,{' '}
        <Link to="/admin/experience" className="text-accent hover:underline">experience</Link>,{' '}
        <Link to="/admin/education" className="text-accent hover:underline">education</Link> or{' '}
        <Link to="/admin/certifications" className="text-accent hover:underline">certification</Link>, and they appear
        here. You can change the category and order.
      </p>

      {!editing && <StatusBanner status={status} onDismiss={() => setStatus(EMPTY_STATUS)} />}

      <AdminModal
        open={Boolean(editing)}
        onClose={closeModal}
        status={status}
        maxWidth="max-w-xl"
        title={`Edit ${editing?.name}`}
        subtitle="To change the name, edit the items that use this skill."
      >
        <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="skill-category" className={labelClass}>
                Category <span className="text-red">*</span>
              </label>
              <input
                id="skill-category"
                required
                maxLength={100}
                list="skill-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Frontend"
                className={inputClass}
              />
              <datalist id="skill-categories">
                {categories.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <p className="text-[11px] text-muted mt-1">Choose one or type a new one.</p>
            </div>

            <div>
              <label htmlFor="skill-order" className={labelClass}>
                Display Order
              </label>
              <input
                id="skill-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className={inputClass}
              />
              <p className="text-[11px] text-muted mt-1">Smaller numbers come first.</p>
            </div>
          </div>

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
              {saving ? 'Saving...' : 'Update Skill'}
            </button>
          </div>
        </Form>
      </AdminModal>

      {skills.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills by name or category..."
            className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
          />
          {search && (
            <span className="text-xs text-muted">
              Showing {filteredSkills.length} of {skills.length}
            </span>
          )}
        </div>
      )}

      {loading || filteredSkills.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
          {loading
            ? 'Loading skills...'
            : search
              ? 'No skills match your search.'
              : 'No skills yet. Add a project with its technologies to see them here.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {Object.entries(groupSkills(usedSkills)).map(([name, items]) => (
            <div key={name} className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3 mb-2">
                <h3 className="text-sm font-bold text-accent uppercase tracking-wider">
                  <span className="text-green mr-1.5">$</span>
                  {name}
                </h3>
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <ul>
                {items.map((skill) => (
                  <li key={skill.id} className="flex items-center justify-between gap-3 py-2 border-b border-border/50 last:border-0">
                    <div className="min-w-0">
                      <div className="text-sm text-text break-words">{skill.name}</div>
                      <div className="text-[11px] text-green">{describeUse(skill.used_in)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEdit(skill)}
                      aria-label={`Edit ${skill.name}`}
                      className="px-2 py-1 text-xs text-accent hover:underline"
                    >
                      Edit
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {unusedSkills.length > 0 && (
        <div className="bg-card border border-dashed border-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-muted">Not shown on your site</h3>
          <p className="text-[11px] text-muted mt-1 mb-4">Nothing uses these skills now. They come back when you use them again.</p>
          <div className="flex flex-wrap gap-2.5">
            {unusedSkills.map((skill) => (
              <span
                key={skill.id}
                className="inline-flex items-center gap-2 bg-surface border border-border rounded-lg px-3 py-1.5 text-xs text-muted"
              >
                {skill.name}
                <button
                  type="button"
                  onClick={() => handleDelete(skill)}
                  aria-label={`Remove ${skill.name}`}
                  className="-my-1 -mr-2 px-2 py-1 text-sm hover:text-red font-bold transition-colors"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
