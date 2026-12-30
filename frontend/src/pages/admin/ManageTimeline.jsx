import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { adminFetch, getSettings, getTimeline } from '../../api';
import Form from '../../components/Form';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL, formatDate, hasValidUrl, resolveMediaUrl, toDateInput } from '../../utils/site';
import { TIMELINE_CATEGORY_LIST, getTimelineCategoryMeta } from '../../utils/timeline';

const todayDate = () => toDateInput(new Date());

export default function ManageTimeline() {
  const confirm = useConfirm();
  // Set by the "+ New Post" button on the Overview page
  const openedToCompose = Boolean(useLocation().state?.compose);
  const [settings, setSettings] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showExtras, setShowExtras] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  // Composer State
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('skill');
  const [eventDate, setEventDate] = useState(todayDate());
  const [tags, setTags] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  const loadData = async () => {
    try {
      const [timelineData, settingsData] = await Promise.all([
        getTimeline(),
        getSettings().catch(() => null)
      ]);
      setPosts(Array.isArray(timelineData) ? timelineData : []);
      if (settingsData) setSettings(settingsData);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load timeline posts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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

  const resetComposer = () => {
    setEditId(null);
    setTitle('');
    setContent('');
    setCategory('skill');
    setEventDate(todayDate());
    setTags('');
    setLinkUrl('');
    setImageFile(null);
    setExistingImageUrl('');
    setShowExtras(false);
  };

  const handleEdit = (post) => {
    setEditId(post.id);
    setTitle(post.title || '');
    setContent(post.content || '');
    setCategory(post.category || 'milestone');
    setEventDate(post.event_date ? toDateInput(post.event_date) : todayDate());
    const tagStr = Array.isArray(post.tags) ? post.tags.join(', ') : '';
    setTags(tagStr);
    setLinkUrl(post.link_url || '');
    setExistingImageUrl(post.image_url || '');
    setImageFile(null);
    setShowExtras(Boolean(tagStr || post.link_url));
    setStatus({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean);
    const formData = new FormData();
    formData.append('title', title);
    formData.append('category', category);
    formData.append('event_date', eventDate);
    formData.append('tags', JSON.stringify(tagsArray));
    formData.append('content', content);
    formData.append('link_url', linkUrl);
    formData.append('existing_image_url', existingImageUrl);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const method = editId ? 'PUT' : 'POST';
    const endpoint = editId ? `${API_URL}/api/timeline/${editId}` : `${API_URL}/api/timeline`;

    try {
      const res = await adminFetch(endpoint, {
        method,
        body: formData
      });
      if (res.ok) {
        const wasEdit = Boolean(editId);
        resetComposer();
        await loadData();
        setStatus({ type: 'success', text: wasEdit ? 'Post updated!' : 'Posted to timeline!' });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to save post.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving post.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async ({ id, title: postTitle }) => {
    const ok = await confirm({
      title: `Delete "${postTitle}"?`,
      text: 'This post will be removed from your timeline. You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/timeline/${id}`, {
      method: 'DELETE'
    }).catch(() => null);
    if (res?.ok) {
      if (editId === id) resetComposer();
      await loadData();
      setStatus({ type: 'success', text: 'Post moved to the Recycle Bin.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete post.' });
    }
  };

  const filteredPosts = useMemo(() => {
    if (categoryFilter === 'all') return posts;
    return posts.filter((post) => post.category === categoryFilter);
  }, [posts, categoryFilter]);

  const avatarHref = resolveMediaUrl(settings?.avatar_url);
  const ownerName = settings?.owner_name || 'Lahiru Gajaweera';
  const initials = ownerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="w-full space-y-6 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-accent">Timeline</h2>
        <p className="text-xs text-muted mt-1">
          Post quick updates about new skills, achievements, certifications, and milestones.
        </p>
      </div>

      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />

      {/* Simple FB-Style Post Composer */}
      <Form
        onSubmit={handleSubmit}
        onInvalid={(text) => setStatus({ type: 'error', text })}
        className="bg-card border border-border rounded-xl p-5 shadow-lg space-y-4"
      >
        {editId && (
          <div className="flex items-center justify-between text-xs text-yellow bg-yellow/10 border border-yellow/30 px-3 py-2 rounded-lg">
            <span>Editing post</span>
            <button type="button" onClick={resetComposer} className="hover:underline font-bold">
              Cancel edit
            </button>
          </div>
        )}

        {/* Avatar + Headline */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface border border-border overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold text-accent">
            {avatarHref ? (
              <img src={avatarHref} alt={ownerName} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <input
            required
            aria-label="Title"
            autoFocus={openedToCompose}
            placeholder={`What's new, ${ownerName.split(' ')[0]}? (e.g., Learned Docker)`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 bg-surface border border-border rounded-xl px-4 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
          />
        </div>

        {/* Post Body */}
        <textarea
          required
          aria-label="Post text"
          rows={3}
          placeholder="Write a short update or what you learned..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full bg-surface border border-border rounded-xl p-3.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent resize-y"
        />

        {/* Photo Preview (only when attached) */}
        {previewUrl && (
          <div className="relative inline-block">
            <img
              src={previewUrl}
              alt="Attachment preview"
              className="max-h-52 rounded-lg border border-border object-cover"
            />
            <button
              type="button"
              onClick={() => {
                setImageFile(null);
                setExistingImageUrl('');
              }}
              aria-label="Remove photo"
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-bg/85 border border-border text-xs text-text hover:text-red flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        )}

        {/* Optional Tags & Link (collapsed by default for simplicity) */}
        {showExtras && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <input
              placeholder="Tags (comma separated, e.g. React, Docker)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
            />
            <input
              placeholder="Reference link (optional, https://...)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
            />
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="h-9 inline-flex items-center gap-2 px-3 rounded-lg bg-surface border border-border text-xs text-text hover:text-accent hover:border-accent/50 cursor-pointer transition-colors">
              <svg className="w-4 h-4 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Post category"
              className="h-9 bg-surface border border-border rounded-lg px-3 text-xs text-text focus:outline-none focus:border-accent"
            >
              {TIMELINE_CATEGORY_LIST.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              aria-label="Post date"
              className="h-9 bg-surface border border-border rounded-lg px-3 text-xs text-text focus:outline-none focus:border-accent"
            />

            <button
              type="button"
              onClick={() => setShowExtras((prev) => !prev)}
              className={`h-9 inline-flex items-center px-3 rounded-lg border text-xs transition-colors ${
                showExtras
                  ? 'bg-accent/15 border-accent text-accent'
                  : 'bg-surface border-border text-muted hover:text-text hover:border-accent/50'
              }`}
            >
              {showExtras ? '− Less' : '+ Tags / Link'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {editId && (
              <button
                type="button"
                onClick={resetComposer}
                className="h-9 px-4 rounded-lg border border-border text-xs text-muted hover:text-text"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="h-9 bg-accent text-bg font-bold px-6 rounded-lg text-sm hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {saving ? 'Posting...' : editId ? 'Update' : 'Post'}
            </button>
          </div>
        </div>
      </Form>

      {/* Simple Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1 rounded-full text-xs border transition-colors ${
            categoryFilter === 'all'
              ? 'bg-accent text-bg border-accent font-bold'
              : 'bg-card border-border text-muted hover:text-text'
          }`}
        >
          All ({posts.length})
        </button>
        {TIMELINE_CATEGORY_LIST.map((cat) => (
          <button
            key={cat.value}
            type="button"
            onClick={() => setCategoryFilter(cat.value)}
            className={`px-3 py-1 rounded-full text-xs border transition-colors ${
              categoryFilter === cat.value
                ? 'bg-accent text-bg border-accent font-bold'
                : 'bg-card border-border text-muted hover:text-text'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      {loading ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
          Loading timeline...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-10 text-center text-muted text-sm">
          No posts yet. Write your first update above!
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const meta = getTimelineCategoryMeta(post.category);
            const imageUrl = resolveMediaUrl(post.image_url);
            return (
              <article
                key={post.id}
                className="bg-card border border-border rounded-xl p-5 space-y-3 hover:border-accent/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-surface border border-border overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold text-accent">
                      {avatarHref ? (
                        <img src={avatarHref} alt={ownerName} className="w-full h-full object-cover" />
                      ) : (
                        initials
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-text truncate">{ownerName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${meta.terminalClass}`}>
                          {meta.terminalTag}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">{formatDate(post.event_date)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <button onClick={() => handleEdit(post)} className="text-accent hover:underline">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(post)} className="text-red hover:underline">
                      Delete
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-text mb-1">{post.title}</h3>
                  <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{post.content}</p>
                </div>

                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt={post.title}
                    className="w-full max-h-80 object-cover rounded-lg border border-border"
                  />
                )}

                {(Array.isArray(post.tags) && post.tags.length > 0) || hasValidUrl(post.link_url) ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(post.tags) &&
                        post.tags.map((tag) => (
                          <span key={tag} className="text-[11px] text-accent">
                            [{tag}]
                          </span>
                        ))}
                    </div>
                    {hasValidUrl(post.link_url) && (
                      <a
                        href={post.link_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-green hover:underline"
                      >
                        View Link ↗
                      </a>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
