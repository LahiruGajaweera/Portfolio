import { useEffect, useMemo, useState } from 'react';
import { adminFetch, getProjects } from '../../api';
import Form from '../../components/Form';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import AdminModal from '../../components/admin/AdminModal';
import SkillsField from '../../components/admin/SkillsField';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL, formatDate, getProjectTags, resolveMediaUrl, splitTags, toDateInput } from '../../utils/site';
import { publishToTimeline } from '../../utils/timeline';

const MAX_IMAGES = 7; // the cover and 6 screenshots
const EMPTY_CASE_STUDY = { my_role: '', problem: '', challenges: '', result: '' };
const CASE_STUDY_TEXTS = [
  { key: 'problem', label: 'Problem', placeholder: 'What problem did this project solve, and for whom?' },
  { key: 'challenges', label: 'Challenges', placeholder: 'What was difficult, and how did you solve it?' },
  { key: 'result', label: 'Result', placeholder: 'What came out of it? What did you learn?' }
];

export default function ManageProjects() {
  const confirm = useConfirm();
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
  const [technologies, setTechnologies] = useState('');
  const [skillCategories, setSkillCategories] = useState({}); // of the technologies that are new
  const [tags, setTags] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [projectDate, setProjectDate] = useState('');
  const [initialDate, setInitialDate] = useState('');
  const [featured, setFeatured] = useState(false);
  const [postToTimeline, setPostToTimeline] = useState(true);
  const [caseStudy, setCaseStudy] = useState(EMPTY_CASE_STUDY);
  // The first image is the cover. Saved images have a url, newly picked ones a file: { src, url } or { src, file }
  const [images, setImages] = useState([]);
  const [imagesChanged, setImagesChanged] = useState(false);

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

  // Frees the previews of newly picked files and shows the given saved images
  const resetImages = (urls = []) => {
    images.forEach((image) => image.file && URL.revokeObjectURL(image.src));
    setImages(urls.map((url) => ({ url, src: resolveMediaUrl(url) })));
    setImagesChanged(false);
  };

  const handleAddImages = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // lets the same file be picked again after removing it
    const free = MAX_IMAGES - images.length;
    setStatus(
      files.length > free
        ? { type: 'error', text: `A project can have up to ${MAX_IMAGES} images.` }
        : { type: '', text: '' }
    );
    const added = files.slice(0, free).map((file) => ({ file, src: URL.createObjectURL(file) }));
    setImages((prev) => [...prev, ...added]);
    setImagesChanged(true);
  };

  const handleRemoveImage = (image) => {
    if (image.file) URL.revokeObjectURL(image.src);
    setImages((prev) => prev.filter((item) => item !== image));
    setImagesChanged(true);
  };

  const handleMakeCover = (image) => {
    setImages((prev) => [image, ...prev.filter((item) => item !== image)]);
    setImagesChanged(true);
  };

  const favouriteCount = projects.filter((p) => Boolean(p.featured)).length;

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const tagMatch = getProjectTags(p).some((t) => String(t).toLowerCase().includes(q));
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
    setTechnologies('');
    setSkillCategories({});
    setTags('');
    setDemoUrl('');
    setSourceUrl('');
    setProjectDate(toDateInput(new Date()));
    setInitialDate(toDateInput(new Date()));
    setFeatured(false);
    setPostToTimeline(true);
    setCaseStudy(EMPTY_CASE_STUDY);
    resetImages();
    setIsEditing(false);
  };

  const handleEditClick = (p) => {
    setEditId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setTechnologies((p.technologies || []).join(', '));
    setSkillCategories({});
    setTags((p.tags || []).join(', '));
    setDemoUrl(p.demo_url || '');
    setSourceUrl(p.source_url || '');
    setProjectDate(toDateInput(p.created_at));
    setInitialDate(toDateInput(p.created_at));
    setFeatured(Boolean(p.featured));
    setPostToTimeline(false);
    setCaseStudy({
      my_role: p.my_role || '',
      problem: p.problem || '',
      challenges: p.challenges || '',
      result: p.result || ''
    });
    resetImages([p.image_url, ...(Array.isArray(p.screenshots) ? p.screenshots : [])].filter(Boolean));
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

    const res = await adminFetch(`${API_URL}/api/projects/${p.id}/featured`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: nextFeatured })
    }).catch(() => null);

    if (res?.ok) {
      await loadProjects();
      setStatus({
        type: 'success',
        text: nextFeatured ? `"${p.title}" marked as favourite.` : `"${p.title}" removed from favourites.`
      });
    } else {
      const data = await res?.json().catch(() => ({}));
      setStatus({ type: 'error', text: data?.error || 'Failed to update favourite status.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    const [cover, ...screenshots] = images;

    // Use FormData instead of JSON so we can send the image files
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('technologies', JSON.stringify(splitTags(technologies)));
    formData.append('skill_categories', JSON.stringify(skillCategories));
    formData.append('tags', JSON.stringify(splitTags(tags)));
    formData.append('demo_url', demoUrl);
    formData.append('source_url', sourceUrl);
    // Sent only when changed, so an untouched project keeps its exact original time
    if (projectDate && projectDate !== initialDate) formData.append('project_date', projectDate);
    formData.append('featured', featured ? 'true' : 'false');
    formData.append('post_to_timeline', postToTimeline ? 'true' : 'false');
    formData.append('existing_image_url', cover?.url || '');
    if (cover?.file) formData.append('image', cover.file);
    Object.entries(caseStudy).forEach(([key, value]) => formData.append(key, value));
    formData.append('existing_screenshots', JSON.stringify(screenshots.flatMap((image) => image.url ?? [])));
    screenshots.forEach((image) => image.file && formData.append('screenshots', image.file));

    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `${API_URL}/api/projects/${editId}` : `${API_URL}/api/projects`;

    try {
      const res = await adminFetch(url, {
        method,
        body: formData // Don't set Content-Type header, browser does it automatically
      });

      if (res.ok) {
        const wasEdit = Boolean(editId);
        const saved = await res.json().catch(() => ({}));
        const alsoPosted = editId ? postToTimeline : saved.timeline_posted;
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

  const handleDelete = async ({ id, title: projectTitle }) => {
    const ok = await confirm({
      title: `Delete "${projectTitle}"?`,
      text: 'This project will be removed from your site. You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/projects/${id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      if (editId === id) resetForm();
      await loadProjects();
      setStatus({ type: 'success', text: 'Project moved to the Recycle Bin.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete project.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Projects</h2>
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

      {!isEditing && (
        <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />
      )}

      <AdminModal
        open={isEditing}
        onClose={resetForm}
        status={status}
        changed={imagesChanged}
        maxWidth="max-w-3xl"
        title={editId ? 'Edit Project' : 'Create New Project'}
        subtitle="Fill in the project details below. Press Esc or ✕ to close."
      >
        <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-4">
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
                Other Tags (comma separated)
              </label>
              <input
                placeholder="Full-Stack, Team Project"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <SkillsField
            id="project-technologies"
            label="Technologies"
            hint="Languages, frameworks and tools you used. They are added to your Skills."
            value={technologies}
            onChange={setTechnologies}
            categories={skillCategories}
            onCategoriesChange={setSkillCategories}
          />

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

          {/* Project date */}
          <div className="sm:w-1/2 sm:pr-2">
            <label htmlFor="project-date" className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
              Project Date
            </label>
            <input
              id="project-date"
              type="date"
              required
              value={projectDate}
              onChange={(e) => setProjectDate(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
            />
            <p className="text-[11px] text-muted mt-1">Shown on the site and used to sort projects.</p>
          </div>

          {/* Images: the first one is the cover */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] text-muted uppercase tracking-wider">Project Images</span>
              <span className="text-[11px] text-muted">
                {images.length}/{MAX_IMAGES}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((image, index) => (
                <div
                  key={image.src}
                  className={`relative rounded-lg border overflow-hidden bg-surface ${index === 0 ? 'border-accent' : 'border-border'}`}
                >
                  <img src={image.src} alt={`Project image ${index + 1}`} className="w-full h-24 object-cover" />
                  {index === 0 ? (
                    <span className="block text-center text-[11px] font-bold py-1.5 bg-accent text-bg">Cover</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeCover(image)}
                      aria-label={`Make image ${index + 1} the cover`}
                      className="block w-full text-center text-[11px] py-1.5 text-accent hover:bg-accent/10 transition-colors"
                    >
                      Make cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(image)}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-bg/85 border border-border text-xs text-text hover:text-red"
                  >
                    ✕
                  </button>
                </div>
              ))}
              {images.length < MAX_IMAGES && (
                <label className="min-h-24 flex items-center justify-center rounded-lg border border-dashed border-accent/50 bg-surface text-xs text-accent font-semibold hover:bg-accent/10 focus-within:border-accent cursor-pointer transition-colors">
                  + Add images
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleAddImages}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
            <p className="text-[11px] text-muted mt-1.5">
              You can pick several at once, up to 5 MB each. The cover is shown on project cards, the others on the project's own page.
            </p>
          </div>

          {/* Favourite */}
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

          {/* Case study, all optional */}
          <div className="border-t border-border pt-4 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-green">Project details page (optional)</h4>
              <p className="text-[11px] text-muted mt-0.5">Anything left empty is not shown on the site.</p>
            </div>

            <div>
              <label htmlFor="project-role" className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                My Role
              </label>
              <input
                id="project-role"
                maxLength={255}
                placeholder="e.g., Backend developer in a team of 4"
                value={caseStudy.my_role}
                onChange={(e) => setCaseStudy((prev) => ({ ...prev, my_role: e.target.value }))}
                className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent"
              />
            </div>

            {CASE_STUDY_TEXTS.map((field) => (
              <div key={field.key}>
                <label htmlFor={`project-${field.key}`} className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                  {field.label}
                </label>
                <textarea
                  id={`project-${field.key}`}
                  rows={3}
                  placeholder={field.placeholder}
                  value={caseStudy[field.key]}
                  onChange={(e) => setCaseStudy((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  className="w-full bg-surface border border-border rounded-lg p-2.5 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-accent resize-y"
                />
              </div>
            ))}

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
        </Form>
      </AdminModal>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects by title, slug, or tag..."
          className="w-full sm:max-w-sm bg-card border border-border rounded-lg px-3.5 py-2 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
        />
        {search && (
          <span className="text-xs text-muted">
            Showing {filteredProjects.length} of {projects.length}
          </span>
        )}
      </div>

      <div className="bg-card border border-border rounded-lg overflow-x-auto">
        {loading ? (
          <p className="p-8 text-center text-muted text-sm">Loading projects...</p>
        ) : (
          <>
            <table className="block lg:table w-full text-left text-sm lg:min-w-[640px]">
              <thead className="hidden lg:table-header-group bg-surface border-b border-border text-muted">
                <tr>
                  <th className="p-4 font-normal">Image</th>
                  <th className="p-4 font-normal">Title</th>
                  <th className="p-4 font-normal">Date</th>
                  <th className="p-4 font-normal">Favourite</th>
                  <th className="p-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="block lg:table-row-group">
                {filteredProjects.map((p) => (
                  <tr key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 lg:p-0 lg:table-row border-b border-border last:border-0 hover:bg-surface/50">
                    <td className="lg:table-cell lg:p-4">
                      {p.image_url ? (
                        <img src={resolveMediaUrl(p.image_url)} alt="" className="w-16 h-10 object-cover rounded border border-border" />
                      ) : (
                        <div className="w-16 h-10 bg-surface rounded border border-border flex items-center justify-center text-xs text-muted">None</div>
                      )}
                    </td>
                    <td className="flex-1 basis-3/5 min-w-0 lg:table-cell lg:p-4">
                      <div className="font-bold">{p.title}</div>
                      <div className="text-muted text-xs">
                        {p.slug}
                        {p.screenshots?.length > 0 && <span className="text-green"> · {p.screenshots.length + (p.image_url ? 1 : 0)} images</span>}
                      </div>
                    </td>
                    <td className="lg:table-cell lg:p-4 text-muted text-xs whitespace-nowrap">
                      {formatDate(p.created_at)}
                    </td>
                    <td className="lg:table-cell lg:p-4">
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
                    <td className="w-full lg:w-auto lg:table-cell lg:p-4 lg:text-right">
                      <div className="flex lg:justify-end gap-5 lg:gap-3 pt-2 lg:pt-0 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={async () => {
                            setStatus({ type: '', text: '' });
                            const res = await publishToTimeline({
                              title: `Built ${p.title}`,
                              content: p.description,
                              category: 'project',
                              eventDate: toDateInput(p.created_at),
                              tags: getProjectTags(p),
                              existingImageUrl: p.image_url || '',
                              linkUrl: p.demo_url || p.source_url || ''
                            });
                            setStatus(
                              res.ok
                                ? { type: 'success', text: `Posted "${p.title}" to Timeline!` }
                                : { type: 'error', text: res.error || 'Failed to post project to Timeline.' }
                            );
                          }}
                          className="text-green hover:underline"
                        >
                          + Timeline
                        </button>
                        <button onClick={() => handleEditClick(p)} className="text-accent hover:underline">Edit</button>
                        <button onClick={() => handleDelete(p)} className="text-red hover:underline">Delete</button>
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
