import { useEffect, useState } from 'react';
import { getProjects } from '../../api';

const API_URL = 'http://localhost:8000';

export default function ManageProjects() {
  const [projects, setProjects] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  
  // Form State
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  const loadProjects = () => getProjects().then(setProjects);

  useEffect(() => { loadProjects(); }, []);

  const favouriteCount = projects.filter(p => Boolean(p.featured)).length;

  const resetForm = () => {
    setEditId(null); setTitle(''); setDescription(''); setTags(''); 
    setDemoUrl(''); setSourceUrl(''); setFeatured(false); setImageFile(null); setExistingImageUrl('');
    setIsEditing(false);
  };

  const handleEditClick = (p) => {
    setEditId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setTags(p.tags.join(', '));
    setDemoUrl(p.demo_url || '');
    setSourceUrl(p.source_url || '');
    setFeatured(Boolean(p.featured));
    setExistingImageUrl(p.image_url || '');
    setImageFile(null); // Reset file input
    setIsEditing(true);
  };

  const handleToggleFeatured = async (p) => {
    const nextFeatured = !Boolean(p.featured);
    if (nextFeatured && favouriteCount >= 3) {
      alert('You can only select up to 3 favourite projects. Unstar one first.');
      return;
    }

    const res = await fetch(`${API_URL}/api/projects/${p.id}/featured`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ featured: nextFeatured })
    });

    if (res.ok) {
      loadProjects();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Failed to update favourite status.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const tagsArray = tags.split(',').map(t => t.trim()).filter(Boolean);
    
    // Use FormData instead of JSON so we can send the image file
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('tags', JSON.stringify(tagsArray)); // Send as JSON string
    formData.append('demo_url', demoUrl);
    formData.append('source_url', sourceUrl);
    formData.append('featured', featured ? 'true' : 'false');
    formData.append('existing_image_url', existingImageUrl);
    
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const method = editId ? 'PUT' : 'POST';
    const url = editId ? `${API_URL}/api/projects/${editId}` : `${API_URL}/api/projects`;

    const res = await fetch(url, {
      method,
      credentials: 'include',
      body: formData // Don't set Content-Type header, browser does it automatically
    });

    if (res.ok) {
      resetForm();
      loadProjects();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Error saving project.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this project?")) return;
    await fetch(`${API_URL}/api/projects/${id}`, { method: 'DELETE', credentials: 'include' });
    loadProjects();
  };

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-accent">Manage Projects</h2>
          <p className="text-xs text-muted mt-1">
            Favourites shown on Home:{' '}
            <span className={favouriteCount === 3 ? 'text-green font-bold' : 'text-yellow font-bold'}>
              {favouriteCount} / 3
            </span>
          </p>
        </div>
        {!isEditing && (
          <button onClick={() => setIsEditing(true)} className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm">
            + Add New Project
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="bg-card border border-border p-6 rounded-lg mb-8 max-w-2xl">
          <h3 className="text-lg font-bold mb-4 text-green">{editId ? 'Edit Project' : 'Create New Project'}</h3>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <input required placeholder="Project Title" value={title} onChange={e => setTitle(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
            <textarea required placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} className="bg-surface border border-border rounded p-2 text-text h-24" />
            <input placeholder="Tags (comma separated)" value={tags} onChange={e => setTags(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
            <input placeholder="Live Demo URL" value={demoUrl} onChange={e => setDemoUrl(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
            <input placeholder="Source Code URL" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} className="bg-surface border border-border rounded p-2 text-text" />
            
            <label className="flex items-center gap-3 bg-surface border border-border p-3 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={e => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#22D3EE]"
              />
              <span className="text-sm text-text">
                Mark as Favourite <span className="text-xs text-muted">(show in Home Selected Work, max 3)</span>
              </span>
            </label>

            <div className="border border-border p-3 rounded bg-surface">
              <label className="block text-sm text-muted mb-2">Project Screenshot</label>
              <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])} className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-accent file:text-bg hover:file:bg-[#67E8F9]" />
            </div>

            <div className="flex gap-4 mt-2">
              <button type="submit" className="bg-accent text-bg font-bold px-6 py-2 rounded">{editId ? 'Update Project' : 'Save Project'}</button>
              <button type="button" onClick={resetForm} className="text-muted hover:text-text px-4 py-2">Cancel</button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="bg-card border border-border rounded-lg overflow-x-auto">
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
            {projects.map(p => (
              <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                <td className="p-4">
                  {p.image_url ? (
                    <img src={`${API_URL}${p.image_url}`} alt="screenshot" className="w-16 h-10 object-cover rounded border border-border" />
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
                  <div className="flex justify-end gap-3">
                    <button onClick={() => handleEditClick(p)} className="text-accent hover:underline">Edit</button>
                    <button onClick={() => handleDelete(p.id)} className="text-red hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {projects.length === 0 && <p className="p-6 text-center text-muted">No projects found.</p>}
      </div>
    </div>
  );
}
