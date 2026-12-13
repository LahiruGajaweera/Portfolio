import { useEffect, useMemo, useState } from 'react';
import { getProjects } from '../../api';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL, resolveMediaUrl } from '../../utils/site';
import { publishToTimeline } from '../../utils/timeline';

export default function ManageProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });

  // Form State
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [postToTimeline, setPostToTimeline] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  const loadProjects = async () => {
    try {
      const data = await getProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load projects.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') resetForm();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing]);

  const previewUrl = useMemo(() => {
    if (imageFile) return URL.createObjectURL(imageFile);
    return resolveMediaUrl(existingImageUrl);
  }, [imageFile, existingImageUrl]);

  useEffect(() => {
    return () => {
      if (imageFile && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [imageFile, previewUrl]);

  const favouriteCount = projects.filter((p) => Boolean(p.featured)).length;

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const tagMatch = Array.isArray(p.tags)
        ? p.tags.some((t) => String(t).toLowerCase().includes(q))
        : false;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        tagMatch
      );
    });
  }, [projects, search]);

  const resetForm = () => {
    setEditId(null);
    setTitle('');
    setDescription('');
    setTags('');
    setDemoUrl('');
    setSourceUrl('');
    setFeatured(false);
    setPostToTimeline(true);
    setImageFile(null);
    setExistingImageUrl('');
    setIsEditing(false);
  };

  const handleEditClick = (p) => {
    setEditId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setTags(Array.isArray(p.tags) ? p.tags.join(', ') : '');
    setDemoUrl(p.demo_url || '');
    setSourceUrl(p.source_url || '');
    setFeatured(Boolean(p.featured));
    setPostToTimeline(false);
    setExistingImageUrl(p.image_url || '');
    setImageFile(null);
    setStatus({ type: '', text: '' });
    setIsEditing(true);
  };

  const handleToggleFeatured = async (p) => {
    const nextFeatured = !Boolean(p.featured);
    setStatus({ type: '', text: '' });
    if (nextFeatured && favouriteCount >= 3) {
      setStatus({ type: 'error', text: 'You can only select up to 3 favourite projects. Unstar one first.' });
      return;
    }

    const res = await fetch(`${API_URL}/api/projects/${p.id}/featured`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ featured: nextFeatured })
    });

    if (res.ok) {
      await loadProjects();
      setStatus({
        type: 'success',
        text: nextFeatured ? `"${p.title}" marked as favourite.` : `"${p.title}" removed from favourites.`
      });
    } else {
      const data = await res.json().catch(() => ({}));
      setStatus({ type: 'error', text: data.error || 'Failed to update favourite status.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean);

    // Use FormData instead of JSON so we can send the image file
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('tags', JSON.stringify(tagsArray)); // Send as JSON string
    formData.append('demo_url', demoUrl);
    formData.append('source_url', sourceUrl);
    formData.append('featured', featured ? 'true' : 'false');
    formData.append('post_to_timeline', postToTimeline ? 'true' : 'false');
    formData.append('existing_image_url', existingImageUrl);

    if (imageFile) {
      formData.append('image', imageFile);
    }

    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `${API_URL}/api/projects/${editId}` : `${API_URL}/api/projects`;

    try {
      const res = await fetch(url, {
        method,
        credentials: 'include',
        body: formData // Don't set Content-Type header, browser does it automatically
      });

      if (res.ok) {
        const wasEdit = Boolean(editId);
        const alsoPosted = postToTimeline;
        resetForm();
        await loadProjects();
        setStatus({
          type: 'success',
          text: `${wasEdit ? 'Project updated' : 'Project created'}${alsoPosted ? ' and posted to Timeline' : ''}!`
        });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Error saving project.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving project.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project?')) return;
    setStatus({ type: '', text: '' });
    const res = await fetch(`${API_URL}/api/projects/${id}`, { method: 'DELETE', credentials: 'include' });
    if (res.ok) {
      if (editId === id) resetForm();
      await loadProjects();
      setStatus({ type: 'success', text: 'Project deleted.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete project.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Manage Projects</h2>
          <p className="text-xs text-muted mt-1">
            Favourites shown on Home:{' '}
            <span className={favouriteCount === 3 ? 'text-green font-bold' : 'text-yellow font-bold'}>
              {favouriteCount} / 3
            </span>
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setStatus({ type: '', text: '' });
            setIsEditing(true);
          }}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add New Project
        </button>
      </div>

      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />

      {isEditing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          onClick={resetForm}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-card border border-border rounded-xl shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm flex items-center justify-between gap-3 px-6 py-4 border-b border-border">
              <div>
                <h3 id="project-modal-title" className="text-lg font-bold text-green">
                  {editId ? 'Edit Project' : 'Create New Project'}
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  Fill in the project details below. Press Esc or ✕ to close.
                </p>
              </div>
              <button
                type="button"
                onClick={resetForm}
                aria-label="Close modal"
                className="px-2.5 py-1 rounded border border-border text-xs text-muted hover:text-text hover:border-accent transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Compact 2-Column Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Row 1: Title + Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Project Title <span className="text-red">*</span>
                  </label>
                  <input
                    required
                    placeholder="e.g., Inventory System"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Tags (comma separated)
                  </label>
                  <input
                    placeholder="React, Node.js, MySQL"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Row 2: Description */}
              <div>
                <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                  Description <span className="text-red">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Briefly describe what this project does and what problem it solves..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent resize-y"
                />
              </div>

              {/* Row 3: Demo URL + Source URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Live Demo URL
                  </label>
                  <input
                    placeholder="https://demo.example.com"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                    Source Code URL
                  </label>
                  <input
                    placeholder="https://github.com/..."
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Row 4: Screenshot Upload + Favourite Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                <div className="border border-border p-3.5 rounded-lg bg-surface flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] text-muted uppercase tracking-wider">
                      Project Screenshot
                    </label>
                    {previewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setExistingImageUrl('');
                        }}
                        className="text-[11px] text-red hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Project preview"
                      className="w-full h-24 object-cover rounded border border-border"
                    />
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-accent file:text-bg hover:file:bg-[#67E8F9] cursor-pointer"
                  />
                </div>

                <label className="border border-border p-3.5 rounded-lg bg-surface flex items-center gap-3 cursor-pointer hover:border-accent/50 transition-colors">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#22D3EE] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-text">
                      Mark as Favourite
                    </span>
                    <span className="block text-[11px] text-muted">
                      Show on Home ({favouriteCount}/3 selected)
                    </span>
                  </div>
                </label>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-muted hover:text-text">
                  <input
                    type="checkbox"
                    checked={postToTimeline}
                    onChange={(e) => setPostToTimeline(e.target.checked)}
                    className="w-4 h-4 accent-[#22D3EE]"
                  />
                  <span>Also post to Journey Timeline</span>
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-text hover:border-accent/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-accent text-bg font-bold px-6 py-2 rounded-lg text-sm hover:opacity-90 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editId ? 'Update Project' : 'Save Project'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects by title, slug, or tag..."
          className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        <span className="text-xs text-muted">
          Showing {filteredProjects.length} of {projects.length}
        </span>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-x-auto">
        {loading ? (
          <p className="p-8 text-center text-muted text-sm">Loading projects...</p>
        ) : (
          <>
            <table className="w-full text-left text-sm min-w-[640px]">
              <thead className="bg-surface border-b border-border text-muted">
                <tr>
                  <th className="p-4 font-normal">Image</th>
                  <th className="p-4 font-normal">Title</th>
                  <th className="p-4 font-normal">Date</th>
                  <th className="p-4 font-normal">Favourite</th>
                  <th className="p-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                    <td className="p-4">
                      {p.image_url ? (
                        <img src={resolveMediaUrl(p.image_url)} alt="screenshot" className="w-16 h-10 object-cover rounded border border-border" />
                      ) : (
                        <div className="w-16 h-10 bg-surface rounded border border-border flex items-center justify-center text-xs text-muted">None</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-bold">{p.title}</div>
                      <div className="text-muted text-xs">{p.slug}</div>
                    </td>
                    <td className="p-4 text-muted text-xs whitespace-nowrap">
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(p)}
                        className={`px-3 py-1 rounded text-xs font-bold border transition-colors whitespace-nowrap ${
                          p.featured
                            ? 'bg-yellow/15 border-yellow text-yellow'
                            : 'bg-surface border-border text-muted hover:border-accent hover:text-accent'
                        }`}
                      >
                        {p.featured ? '★ Favourite' : '☆ Set Favourite'}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={async () => {
                            setStatus({ type: '', text: '' });
                            const res = await publishToTimeline({
                              title: `Built ${p.title}`,
                              content: p.description,
                              category: 'project',
                              eventDate: p.created_at ? String(p.created_at).slice(0, 10) : '',
                              tags: Array.isArray(p.tags) ? p.tags : [],
                              existingImageUrl: p.image_url || '',
                              linkUrl: p.demo_url || p.source_url || ''
                            });
                            setStatus(
                              res.ok
                                ? { type: 'success', text: `Posted "${p.title}" to Timeline!` }
                                : { type: 'error', text: 'Failed to post project to Timeline.' }
                            );
                          }}
                          className="text-green hover:underline"
                        >
                          + Timeline
                        </button>
                        <button onClick={() => handleEditClick(p)} className="text-accent hover:underline">Edit</button>
                        <button onClick={() => handleDelete(p.id)} className="text-red hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredProjects.length === 0 && (
              <p className="p-6 text-center text-muted">
                {search ? 'No projects match your search.' : 'No projects found.'}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
