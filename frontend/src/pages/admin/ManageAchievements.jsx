import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getAchievements } from '../../api';
import Form from '../../components/Form';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import AdminModal from '../../components/admin/AdminModal';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL, formatDate, hasValidUrl, toDateInput } from '../../utils/site';
import { publishToTimeline } from '../../utils/timeline';

export default function ManageAchievements() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [url, setUrl] = useState('');
  const [postToTimeline, setPostToTimeline] = useState(true);
  const [status, setStatus] = useState({ type: '', text: '' });

  const loadItems = async () => {
    try {
      const data = await getAchievements();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load achievements.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setTitle('');
    setDescription('');
    setDate('');
    setUrl('');
    setPostToTimeline(true);
  };

  const openCreateModal = () => {
    setEditId(null);
    setTitle('');
    setDescription('');
    setDate('');
    setUrl('');
    setPostToTimeline(true);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setTitle(item.title || '');
    setDescription(item.description || '');
    setDate(toDateInput(item.date_earned));
    setUrl(item.url || '');
    setPostToTimeline(false);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });
    const method = editId ? 'PUT' : 'POST';
    const endpoint = editId ? `${API_URL}/api/achievements/${editId}` : `${API_URL}/api/achievements`;

    try {
      const res = await adminFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          date_earned: date,
          url,
          post_to_timeline: postToTimeline
        })
      });

      if (res.ok) {
        const wasEdit = Boolean(editId);
        const saved = await res.json().catch(() => ({}));
        const alsoPosted = saved.timeline_posted;
        closeModal();
        await loadItems();
        setStatus({
          type: 'success',
          text: `${wasEdit ? 'Achievement updated' : 'Achievement saved'}${alsoPosted ? ' and posted to Timeline' : ''}!`
        });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to save achievement.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving achievement.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePostToTimeline = async (item) => {
    setStatus({ type: '', text: '' });
    try {
      const res = await publishToTimeline({
        title: item.title,
        content: item.description || item.title,
        category: 'achievement',
        eventDate: toDateInput(item.date_earned),
        tags: ['Achievement'],
        linkUrl: item.url || ''
      });
      if (res.ok) {
        setStatus({ type: 'success', text: `Posted "${item.title}" to Timeline!` });
      } else {
        setStatus({ type: 'error', text: res.error || 'Failed to post achievement to Timeline.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while posting to Timeline.' });
    }
  };

  const handleDelete = async ({ id, title: itemTitle }) => {
    const ok = await confirm({
      title: `Delete "${itemTitle}"?`,
      text: 'This achievement will be removed from your site. You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/achievements/${id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      if (editId === id) closeModal();
      await loadItems();
      setStatus({ type: 'success', text: 'Achievement moved to the Recycle Bin.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete achievement.' });
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Achievements</h2>
          <p className="text-xs text-muted mt-1">
            Total achievements: <span className="text-green font-bold">{items.length}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add Achievement
        </button>
      </div>

      {!isModalOpen && (
        <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />
      )}

      {/* Centered Add / Edit Modal */}
      <AdminModal
        open={isModalOpen}
        onClose={closeModal}
        status={status}
        title={editId ? 'Edit Achievement' : 'Add Achievement'}
        subtitle="Enter achievement details below. Press Esc or ✕ to close."
      >
        <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Achievement Title <span className="text-red">*</span>
              </label>
              <input
                required
                autoFocus
                placeholder="e.g., 1st Place — National Hackathon"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Date Achieved
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
              Description <span className="text-red">*</span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Describe the award, competition, or milestone..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent resize-y"
            />
          </div>

          <div>
            <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
              Reference URL (optional)
            </label>
            <input
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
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
              Also post this achievement to Journey Timeline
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
              {saving ? 'Saving...' : editId ? 'Update Achievement' : 'Save Achievement'}
            </button>
          </div>
        </Form>
      </AdminModal>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search achievements by title or description..."
          className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        {search && (
          <span className="text-xs text-muted">
            Showing {filteredItems.length} of {items.length}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg overflow-x-auto">
        {loading ? (
          <p className="p-8 text-center text-muted text-sm">Loading achievements...</p>
        ) : (
          <>
            <table className="block lg:table w-full text-left text-sm lg:min-w-[640px]">
              <thead className="hidden lg:table-header-group bg-surface border-b border-border text-muted">
                <tr>
                  <th className="p-4 font-normal">Title</th>
                  <th className="p-4 font-normal">Date</th>
                  <th className="p-4 font-normal">Link</th>
                  <th className="p-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="block lg:table-row-group">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 lg:p-0 lg:table-row border-b border-border last:border-0 hover:bg-surface/50">
                    <td className="w-full lg:w-auto lg:table-cell lg:p-4">
                      <div className="font-bold">{item.title}</div>
                      <div className="text-xs text-muted line-clamp-1 mt-0.5">{item.description}</div>
                    </td>
                    <td className="lg:table-cell lg:p-4 text-muted whitespace-nowrap">
                      {formatDate(item.date_earned)}
                    </td>
                    <td className="lg:table-cell lg:p-4 text-xs">
                      {hasValidUrl(item.url) ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:underline whitespace-nowrap"
                        >
                          View ↗
                        </a>
                      ) : (
                        <span className="hidden lg:inline text-muted">—</span>
                      )}
                    </td>
                    <td className="w-full lg:w-auto lg:table-cell lg:p-4 lg:text-right">
                      <div className="flex lg:justify-end gap-5 lg:gap-3 pt-2 lg:pt-0 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handlePostToTimeline(item)}
                          className="text-green hover:underline"
                        >
                          + Timeline
                        </button>
                        <button onClick={() => handleEdit(item)} className="text-accent hover:underline">
                          Edit
                        </button>
                        <button onClick={() => handleDelete(item)} className="text-red hover:underline">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredItems.length === 0 && (
              <p className="p-6 text-center text-muted">
                {search ? 'No achievements match your search.' : 'No achievements found.'}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
