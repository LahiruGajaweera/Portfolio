import { useEffect, useState } from 'react';
import { adminFetch, getEducations } from '../../api';
import Form from '../../components/Form';
import AdminModal from '../../components/admin/AdminModal';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import ImageField from '../../components/admin/ImageField';
import MonthPicker from '../../components/admin/MonthPicker';
import SkillsField from '../../components/admin/SkillsField';
import StatusBanner from '../../components/admin/StatusBanner';
import { inputClass, labelClass } from '../../components/admin/formStyles';
import { formatPeriod } from '../../utils/experience';
import { API_URL, resolveMediaUrl, splitTags } from '../../utils/site';

const EMPTY_STATUS = { type: '', text: '' };
const EMPTY_FORM = {
  school: '',
  school_url: '',
  degree: '',
  field_of_study: '',
  grade: '',
  start_month: '',
  end_month: null, // null means still studying
  description: '',
  skills: '',
  skill_categories: {} // of the skills that are new
};

export default function ManageEducation() {
  const confirm = useConfirm();
  const [educations, setEducations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(EMPTY_STATUS);
  const [form, setForm] = useState(null); // null while closed
  const [editId, setEditId] = useState(null);
  const [image, setImage] = useState(null); // null, { src } or { src, file }
  const [postToTimeline, setPostToTimeline] = useState(false);
  const [changed, setChanged] = useState(false);

  const loadEducations = async () => {
    try {
      const data = await getEducations();
      setEducations(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load education.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEducations();
  }, []);

  const openForm = (item) => {
    setEditId(item?.id ?? null);
    setForm(
      item
        ? {
            school: item.school,
            school_url: item.school_url || '',
            degree: item.degree || '',
            field_of_study: item.field_of_study || '',
            grade: item.grade || '',
            start_month: item.start_month,
            end_month: item.end_month,
            description: item.description || '',
            skills: (item.skills || []).join(', '),
            skill_categories: {}
          }
        : EMPTY_FORM
    );
    setImage(item?.image_url ? { src: resolveMediaUrl(item.image_url) } : null);
    setPostToTimeline(false);
    setChanged(false);
    setStatus(EMPTY_STATUS);
  };

  const closeForm = () => setForm(null);

  const update = (values) => {
    setForm((prev) => ({ ...prev, ...values }));
    setChanged(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(EMPTY_STATUS);

    const formData = new FormData();
    Object.entries({
      ...form,
      end_month: form.end_month ?? '',
      skills: JSON.stringify(splitTags(form.skills)),
      skill_categories: JSON.stringify(form.skill_categories)
    }).forEach(([key, value]) => formData.append(key, value));
    formData.append('post_to_timeline', postToTimeline ? 'true' : 'false');
    if (image?.file) formData.append('image', image.file);
    else if (!image) formData.append('remove_image', 'true');

    try {
      const res = await adminFetch(`${API_URL}/api/educations${editId ? `/${editId}` : ''}`, {
        method: editId ? 'PUT' : 'POST',
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        closeForm();
        await loadEducations();
        setStatus({
          type: 'success',
          text: `"${form.school.trim()}" saved${data.timeline_posted ? ' and posted to Timeline' : ''}!`
        });
      } else {
        setStatus({ type: 'error', text: data.error || 'Failed to save education.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving education.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: `Delete "${item.school}"?`,
      text: 'This education will be removed from your site. You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus(EMPTY_STATUS);
    const res = await adminFetch(`${API_URL}/api/educations/${item.id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      await loadEducations();
      setStatus({ type: 'success', text: `"${item.school}" moved to the Recycle Bin.` });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete education.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Education</h2>
          <p className="text-xs text-muted mt-1">Your degrees, diplomas and schools.</p>
        </div>
        <button
          type="button"
          onClick={() => openForm()}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add Education
        </button>
      </div>

      {!form && <StatusBanner status={status} onDismiss={() => setStatus(EMPTY_STATUS)} />}

      <AdminModal
        open={Boolean(form)}
        onClose={closeForm}
        status={status}
        changed={changed}
        title={editId ? 'Edit Education' : 'Add Education'}
        subtitle="Add each degree, diploma or school separately. The newest is shown first."
      >
        {form && (
          <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="school" className={labelClass}>
                  School or University <span className="text-red">*</span>
                </label>
                <input
                  id="school"
                  required
                  maxLength={255}
                  placeholder="e.g., Uva Wellassa University"
                  value={form.school}
                  onChange={(e) => update({ school: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="school-url" className={labelClass}>
                  Website
                </label>
                <input
                  id="school-url"
                  type="url"
                  maxLength={500}
                  placeholder="https://..."
                  value={form.school_url}
                  onChange={(e) => update({ school_url: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="degree" className={labelClass}>
                  Degree or Qualification
                </label>
                <input
                  id="degree"
                  maxLength={255}
                  placeholder="e.g., BSc (Hons), Diploma, G.C.E. A/L"
                  value={form.degree}
                  onChange={(e) => update({ degree: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="field" className={labelClass}>
                  Field of Study
                </label>
                <input
                  id="field"
                  maxLength={255}
                  placeholder="e.g., Information Technology"
                  value={form.field_of_study}
                  onChange={(e) => update({ field_of_study: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-text cursor-pointer">
              <input
                type="checkbox"
                checked={form.end_month === null}
                onChange={(e) => update({ end_month: e.target.checked ? null : '' })}
                className="w-4 h-4 accent-[#22D3EE] shrink-0"
              />
              I am studying here now
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MonthPicker label="Start" value={form.start_month} onChange={(start_month) => update({ start_month })} />
              {form.end_month !== null && (
                <MonthPicker label="End" value={form.end_month} onChange={(end_month) => update({ end_month })} />
              )}
            </div>
            <p className="text-[11px] text-muted">
              To show when you expect to finish, untick the box and choose a future end date.
            </p>

            <div>
              <label htmlFor="grade" className={labelClass}>
                Grade
              </label>
              <input
                id="grade"
                maxLength={100}
                placeholder="e.g., GPA 3.6, First Class, 3 A passes"
                value={form.grade}
                onChange={(e) => update({ grade: e.target.value })}
                className={inputClass}
              />
            </div>

            <ImageField
              label="School Logo (optional)"
              hint="JPG, PNG, WebP or GIF, up to 5 MB."
              image={image}
              onChange={(next) => {
                setImage(next);
                setChanged(true);
              }}
            />

            <div>
              <label htmlFor="description" className={labelClass}>
                Description
              </label>
              <textarea
                id="description"
                rows={3}
                placeholder="Main subjects, final project, clubs and activities..."
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </div>

            <SkillsField
              id="education-skills"
              value={form.skills}
              onChange={(skills) => update({ skills })}
              categories={form.skill_categories}
              onCategoriesChange={(skill_categories) => update({ skill_categories })}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-muted hover:text-text">
                <input
                  type="checkbox"
                  checked={postToTimeline}
                  onChange={(e) => setPostToTimeline(e.target.checked)}
                  className="w-4 h-4 accent-[#22D3EE]"
                />
                Also post to Timeline
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-text hover:border-accent/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-accent text-bg font-bold px-6 py-2 rounded-lg text-sm hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </Form>
        )}
      </AdminModal>

      {loading || educations.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-10 text-center text-sm text-muted">
          {loading ? 'Loading education...' : 'No education yet. Add your university or school.'}
        </div>
      ) : (
        <ul className="bg-card border border-border rounded-lg divide-y divide-border">
          {educations.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <div className="flex items-center gap-3 flex-1 basis-60 min-w-0">
                {item.image_url && (
                  <img
                    src={resolveMediaUrl(item.image_url)}
                    alt=""
                    className="w-10 h-10 rounded object-contain bg-white border border-border shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-text break-words">{item.school}</div>
                  <div className="text-xs text-muted mt-1">
                    {[
                      [item.degree, item.field_of_study].filter(Boolean).join(', '),
                      formatPeriod(item.start_month, item.end_month)
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-5 text-sm">
                <button type="button" onClick={() => openForm(item)} className="text-accent hover:underline">
                  Edit
                </button>
                <button type="button" onClick={() => handleDelete(item)} className="text-red hover:underline">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
