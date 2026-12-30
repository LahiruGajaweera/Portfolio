import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getCertifications } from '../../api';
import Form from '../../components/Form';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import AdminModal from '../../components/admin/AdminModal';
import ImageField from '../../components/admin/ImageField';
import SkillsField from '../../components/admin/SkillsField';
import StatusBanner from '../../components/admin/StatusBanner';
import { inputClass, labelClass } from '../../components/admin/formStyles';
import { API_URL, formatDate, hasValidUrl, resolveMediaUrl, splitTags, toDateInput } from '../../utils/site';
import { publishToTimeline } from '../../utils/timeline';

const EMPTY_FORM = {
  title: '',
  issuer: '',
  date_earned: '',
  expiry_date: '',
  credential_id: '',
  credential_url: '',
  skills: '',
  skill_categories: {} // of the skills that are new
};

export default function ManageCertifications() {
  const confirm = useConfirm();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null); // null, { src } or { src, file }
  const [changed, setChanged] = useState(false);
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
    setForm(EMPTY_FORM);
    setImage(null);
  };

  const openModal = (cert) => {
    setEditId(cert?.id ?? null);
    setForm(
      cert
        ? {
            title: cert.title || '',
            issuer: cert.issuer || '',
            date_earned: toDateInput(cert.date_earned),
            expiry_date: toDateInput(cert.expiry_date),
            credential_id: cert.credential_id || '',
            credential_url: cert.credential_url || '',
            skills: (cert.skills || []).join(', '),
            skill_categories: {}
          }
        : EMPTY_FORM
    );
    setImage(cert?.image_url ? { src: resolveMediaUrl(cert.image_url) } : null);
    setChanged(false);
    setPostToTimeline(!cert);
    setStatus({ type: '', text: '' });
    setIsModalOpen(true);
  };

  const update = (values) => {
    setForm((prev) => ({ ...prev, ...values }));
    setChanged(true);
  };

  const issuers = Array.from(new Set(certs.map((cert) => cert.issuer)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    const formData = new FormData();
    Object.entries({
      ...form,
      skills: JSON.stringify(splitTags(form.skills)),
      skill_categories: JSON.stringify(form.skill_categories)
    }).forEach(([key, value]) => formData.append(key, value));
    formData.append('post_to_timeline', postToTimeline ? 'true' : 'false');
    if (image?.file) formData.append('image', image.file);
    else if (!image) formData.append('remove_image', 'true');

    const method = editId ? 'PUT' : 'POST';
    const endpoint = editId ? `${API_URL}/api/certifications/${editId}` : `${API_URL}/api/certifications`;

    try {
      const res = await adminFetch(endpoint, {
        method,
        body: formData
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

  const handleDelete = async ({ id, title: itemTitle }) => {
    const ok = await confirm({
      title: `Delete "${itemTitle}"?`,
      text: 'This certification will be removed from your site. You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/certifications/${id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      if (editId === id) closeModal();
      await loadCerts();
      setStatus({ type: 'success', text: 'Certification moved to the Recycle Bin.' });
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
          onClick={() => openModal()}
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
        changed={changed}
        title={editId ? 'Edit Certification' : 'Add Certification'}
        subtitle="The details are the same as on LinkedIn. Only the title and issuer are required."
      >
        <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-4">
          <div>
            <label htmlFor="cert-title" className={labelClass}>
              Certification Title <span className="text-red">*</span>
            </label>
            <input
              id="cert-title"
              required
              autoFocus
              maxLength={255}
              placeholder="e.g., AWS Cloud Practitioner"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="cert-issuer" className={labelClass}>
              Issuer <span className="text-red">*</span>
            </label>
            <input
              id="cert-issuer"
              required
              maxLength={255}
              list="cert-issuers"
              placeholder="e.g., Amazon Web Services"
              value={form.issuer}
              onChange={(e) => update({ issuer: e.target.value })}
              className={inputClass}
            />
            <datalist id="cert-issuers">
              {issuers.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cert-issued" className={labelClass}>
                Issue Date
              </label>
              <input
                id="cert-issued"
                type="date"
                value={form.date_earned}
                onChange={(e) => update({ date_earned: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cert-expiry" className={labelClass}>
                Expiry Date
              </label>
              <input
                id="cert-expiry"
                type="date"
                value={form.expiry_date}
                onChange={(e) => update({ expiry_date: e.target.value })}
                className={inputClass}
              />
              <p className="text-[11px] text-muted mt-1">Leave empty if it does not expire.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cert-id" className={labelClass}>
                Credential ID
              </label>
              <input
                id="cert-id"
                maxLength={255}
                placeholder="e.g., ABC-123456"
                value={form.credential_id}
                onChange={(e) => update({ credential_id: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cert-url" className={labelClass}>
                Credential URL
              </label>
              <input
                id="cert-url"
                type="url"
                maxLength={500}
                placeholder="https://..."
                value={form.credential_url}
                onChange={(e) => update({ credential_url: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <ImageField
            label="Certificate Image or Badge"
            hint="JPG, PNG, WebP or GIF, up to 5 MB."
            image={image}
            onChange={(next) => {
              setImage(next);
              setChanged(true);
            }}
          />

          <SkillsField
            id="cert-skills"
            value={form.skills}
            onChange={(skills) => update({ skills })}
            categories={form.skill_categories}
            onCategoriesChange={(skill_categories) => update({ skill_categories })}
          />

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
        </Form>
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
                    <td className="w-full lg:w-auto lg:table-cell lg:p-4 font-bold">
                      <div className="flex items-center gap-3">
                        {c.image_url && (
                          <img src={resolveMediaUrl(c.image_url)} alt="" className="w-10 h-10 object-contain rounded bg-white border border-border shrink-0" />
                        )}
                        {c.title}
                      </div>
                    </td>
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
                              tags: [c.issuer, ...(c.skills || [])],
                              existingImageUrl: c.image_url || '',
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
                        <button onClick={() => openModal(c)} className="text-accent hover:underline">Edit</button>
                        <button onClick={() => handleDelete(c)} className="text-red hover:underline">Delete</button>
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
