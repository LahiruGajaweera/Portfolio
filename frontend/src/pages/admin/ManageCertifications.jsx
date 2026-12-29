import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getCertifications } from '../../api';
import AdminModal from '../../components/admin/AdminModal';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL, formatDate, hasValidUrl, toDateInput } from '../../utils/site';
import { publishToTimeline } from '../../utils/timeline';

export default function ManageCertifications() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('');
  const [date, setDate] = useState('');
  const [url, setUrl] = useState('');
  const [postToTimeline, setPostToTimeline] = useState(true);
  const [status, setStatus] = useState({ type: '', text: '' });

  const loadCerts = async () => {
    try {
      const data = await getCertifications();
      setCerts(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load certifications.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setTitle('');
    setIssuer('');
    setDate('');
    setUrl('');
    setPostToTimeline(true);
  };

  const openCreateModal = () => {
    setEditId(null);
    setTitle('');
    setIssuer('');
    setDate('');
    setUrl('');
    setPostToTimeline(true);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (cert) => {
    setEditId(cert.id);
    setTitle(cert.title || '');
    setIssuer(cert.issuer || '');
    setDate(toDateInput(cert.date_earned));
    setUrl(cert.credential_url || '');
    setPostToTimeline(false);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });
    const method = editId ? 'PUT' : 'POST';
    const endpoint = editId ? `${API_URL}/api/certifications/${editId}` : `${API_URL}/api/certifications`;

    try {
      const res = await adminFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          issuer,
          date_earned: date,
          credential_url: url,
          post_to_timeline: postToTimeline
        })
      });

      if (res.ok) {
        const wasEdit = Boolean(editId);
        const saved = await res.json().catch(() => ({}));
        const alsoPosted = saved.timeline_posted;
        closeModal();
        await loadCerts();
        setStatus({
          type: 'success',
          text: `${wasEdit ? 'Certification updated' : 'Certification saved'}${alsoPosted ? ' and posted to Timeline' : ''}!`
        });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to save certification.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving certification.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this certification?')) return;
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/certifications/${id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editId === id) closeModal();
      await loadCerts();
      setStatus({ type: 'success', text: 'Certification deleted.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete certification.' });
    }
  };

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return certs;
    return certs.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.issuer?.toLowerCase().includes(q)
    );
  }, [certs, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Certifications</h2>
          <p className="text-xs text-muted mt-1">
            Total certifications: <span className="text-green font-bold">{certs.length}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add Certification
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
        title={editId ? 'Edit Certification' : 'Add Certification'}
        subtitle="Enter credential details below. Press Esc or ✕ to close."
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Certification Title <span className="text-red">*</span>
              </label>
              <input
                required
                autoFocus
                placeholder="e.g., AWS Cloud Practitioner"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Issuer <span className="text-red">*</span>
              </label>
              <input
                required
                placeholder="e.g., Coursera, AWS"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Date Earned
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                Credential URL (optional)
              </label>
              <input
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 bg-surface border border-border p-3 rounded-lg cursor-pointer hover:border-accent/50 transition-colors">
            <input
              type="checkbox"
              checked={postToTimeline}
              onChange={(e) => setPostToTimeline(e.target.checked)}
              className="w-4 h-4 accent-[#22D3EE] shrink-0"
            />
            <span className="text-xs text-text">
              Also publish this certification to Journey Timeline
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
              {saving ? 'Saving...' : editId ? 'Update Certification' : 'Save Certification'}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search certifications by title or issuer..."
          className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        {search && (
          <span className="text-xs text-muted">
            Showing {filteredCerts.length} of {certs.length}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg overflow-x-auto">
        {loading ? (
          <p className="p-8 text-center text-muted text-sm">Loading certifications...</p>
        ) : (
          <>
            <table className="block lg:table w-full text-left text-sm lg:min-w-[600px]">
              <thead className="hidden lg:table-header-group bg-surface border-b border-border text-muted">
                <tr>
                  <th className="p-4 font-normal">Title</th>
                  <th className="p-4 font-normal">Issuer</th>
                  <th className="p-4 font-normal">Date</th>
                  <th className="p-4 font-normal">Credential</th>
                  <th className="p-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="block lg:table-row-group">
                {filteredCerts.map((c) => (
                  <tr key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 lg:p-0 lg:table-row border-b border-border last:border-0 hover:bg-surface/50">
                    <td className="w-full lg:w-auto lg:table-cell lg:p-4 font-bold">{c.title}</td>
                    <td className="lg:table-cell lg:p-4">{c.issuer}</td>
                    <td className="lg:table-cell lg:p-4 text-muted whitespace-nowrap">
                      {formatDate(c.date_earned)}
                    </td>
                    <td className="lg:table-cell lg:p-4 text-xs">
                      {hasValidUrl(c.credential_url) ? (
                        <a
                          href={c.credential_url}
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
                          onClick={async () => {
                            setStatus({ type: '', text: '' });
                            const res = await publishToTimeline({
                              title: `Earned ${c.title}`,
                              content: `Completed certification from ${c.issuer}.`,
                              category: 'certification',
                              eventDate: toDateInput(c.date_earned),
                              tags: [c.issuer],
                              linkUrl: c.credential_url || ''
                            });
                            setStatus(
                              res.ok
                                ? { type: 'success', text: `Posted "${c.title}" to Timeline!` }
                                : { type: 'error', text: res.error || 'Failed to post certification to Timeline.' }
                            );
                          }}
                          className="text-green hover:underline"
                        >
                          + Timeline
                        </button>
                        <button onClick={() => handleEdit(c)} className="text-accent hover:underline">Edit</button>
                        <button onClick={() => handleDelete(c.id)} className="text-red hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCerts.length === 0 && (
              <p className="p-6 text-center text-muted">
                {search ? 'No certifications match your search.' : 'No certifications found.'}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
