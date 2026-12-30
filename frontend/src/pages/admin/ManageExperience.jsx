import { useEffect, useRef, useState } from 'react';
import { adminFetch, getExperiences } from '../../api';
import Form from '../../components/Form';
import AdminModal from '../../components/admin/AdminModal';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import ImageField from '../../components/admin/ImageField';
import MonthPicker from '../../components/admin/MonthPicker';
import SkillsField from '../../components/admin/SkillsField';
import StatusBanner from '../../components/admin/StatusBanner';
import { inputClass, labelClass } from '../../components/admin/formStyles';
import {
  EMPLOYMENT_TYPES,
  WORK_MODES,
  formatDuration,
  formatPeriod,
  getCompanyPeriod,
  thisMonth
} from '../../utils/experience';
import { API_URL, resolveMediaUrl, splitTags } from '../../utils/site';

const EMPTY_STATUS = { type: '', text: '' };
const isCurrent = (position) => position.end === null;

export default function ManageExperience() {
  const confirm = useConfirm();
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(EMPTY_STATUS);

  // The open form, or null:
  // { id, heading, hint, company, companyUrl, image, positions, postToTimeline, leaveIds, skillCategories }
  const [form, setForm] = useState(null);
  const [changed, setChanged] = useState(false);
  const nextKey = useRef(1);

  const loadExperiences = async () => {
    try {
      const data = await getExperiences();
      setExperiences(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load work experience.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExperiences();
  }, []);

  // key and isOpen are only for the form: a closed position shows one line instead of its fields
  const newPosition = (values) => ({
    key: nextKey.current++,
    title: '',
    employment_type: '',
    work_mode: '',
    location: '',
    start: '',
    end: null,
    description: '',
    skills: '',
    isOpen: true,
    ...values
  });

  const update = (values) => {
    setForm((prev) => ({ ...prev, ...values }));
    setChanged(true);
  };

  const openForm = (values) => {
    setForm({ id: null, company: '', companyUrl: '', image: null, postToTimeline: false, leaveIds: [], skillCategories: {}, ...values });
    setChanged(false);
    setStatus(EMPTY_STATUS);
  };

  const closeForm = () => setForm(null);

  const toForm = (item) => ({
    id: item.id,
    company: item.company,
    companyUrl: item.company_url || '',
    image: item.image_url ? { src: resolveMediaUrl(item.image_url) } : null,
    positions: item.positions.map((position, index) =>
      newPosition({
        ...Object.fromEntries(Object.entries(position).filter(([, value]) => value !== null)),
        skills: (position.skills || []).join(', '),
        isOpen: index === 0
      })
    )
  });

  // A promotion starts this month, in the same place, and ends the position held until now
  const withPromotion = (positions) => {
    const month = thisMonth();
    const { employment_type, work_mode, location } = positions[0];
    return [
      newPosition({ employment_type, work_mode, location, start: month }),
      ...positions.map((position) => (isCurrent(position) ? { ...position, end: month } : position))
    ];
  };

  const handleAdd = () =>
    openForm({
      heading: 'Add Experience',
      hint: 'Add the company and your first position there. Promotions can be added later.',
      positions: [newPosition()],
      postToTimeline: true
    });

  const handleEdit = (item) =>
    openForm({ ...toForm(item), heading: `Edit ${item.company}`, hint: 'Newest position first.' });

  const handlePromotion = (item) => {
    const values = toForm(item);
    const positions = values.positions.map((position) => ({ ...position, isOpen: false }));
    openForm({
      ...values,
      positions: withPromotion(positions),
      heading: `Promotion at ${item.company}`,
      hint: 'Enter the new job title. Your previous position ends when this one starts.',
      postToTimeline: true
    });
    setChanged(true);
  };

  const handleLeave = (item) => {
    const values = toForm(item);
    openForm({
      ...values,
      positions: values.positions.map((position) =>
        isCurrent(position) ? { ...position, end: thisMonth() } : position
      ),
      heading: `Leaving ${item.company}`,
      hint: 'The end date is set to this month. Change it if needed, then save.'
    });
    setChanged(true);
  };

  const updatePosition = (index, values) => {
    const positions = form.positions.map((position, i) => (i === index ? { ...position, ...values } : position));
    // While the previous position ends exactly where this one starts, the two dates move together
    const previous = positions[index + 1];
    if (values.start && previous && previous.end === form.positions[index].start) {
      positions[index + 1] = { ...previous, end: values.start };
    }
    update({ positions });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(EMPTY_STATUS);

    const formData = new FormData();
    formData.append('company', form.company);
    formData.append('company_url', form.companyUrl);
    formData.append(
      'positions',
      JSON.stringify(
        form.positions.map(({ key, isOpen, ...position }) => ({ ...position, skills: splitTags(position.skills) }))
      )
    );
    formData.append('skill_categories', JSON.stringify(form.skillCategories));
    formData.append('leave_ids', JSON.stringify(form.leaveIds));
    formData.append('post_to_timeline', form.postToTimeline ? 'true' : 'false');
    if (form.image?.file) formData.append('image', form.image.file);
    else if (!form.image) formData.append('remove_image', 'true');

    try {
      const res = await adminFetch(`${API_URL}/api/experiences${form.id ? `/${form.id}` : ''}`, {
        method: form.id ? 'PUT' : 'POST',
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        closeForm();
        await loadExperiences();
        setStatus({
          type: 'success',
          text: `"${form.company.trim()}" saved${data.timeline_posted ? ' and posted to Timeline' : ''}!`
        });
      } else {
        setStatus({ type: 'error', text: data.error || 'Failed to save work experience.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while saving work experience.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: `Delete "${item.company}"?`,
      text: 'The company and all its positions will be removed from your site. You can restore them from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    setStatus(EMPTY_STATUS);
    const res = await adminFetch(`${API_URL}/api/experiences/${item.id}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      await loadExperiences();
      setStatus({ type: 'success', text: `"${item.company}" moved to the Recycle Bin.` });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete work experience.' });
    }
  };

  // Offered when a new job is added: the companies where a position is still held
  const currentJobs = experiences.filter((item) => item.positions.some(isCurrent));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Work Experience</h2>
          <p className="text-xs text-muted mt-1">Companies you worked at and your positions in each.</p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="bg-accent text-bg font-bold px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
        >
          + Add Experience
        </button>
      </div>

      {!form && <StatusBanner status={status} onDismiss={() => setStatus(EMPTY_STATUS)} />}

      <AdminModal
        open={Boolean(form)}
        onClose={closeForm}
        status={status}
        changed={changed}
        maxWidth="max-w-3xl"
        title={form?.heading}
        subtitle={form?.hint}
      >
        {form && (
          <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="company" className={labelClass}>
                  Company <span className="text-red">*</span>
                </label>
                <input
                  id="company"
                  required
                  maxLength={255}
                  placeholder="e.g., ABC Software"
                  value={form.company}
                  onChange={(e) => update({ company: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="company-url" className={labelClass}>
                  Company Website (optional)
                </label>
                <input
                  id="company-url"
                  type="url"
                  maxLength={500}
                  placeholder="https://..."
                  value={form.companyUrl}
                  onChange={(e) => update({ companyUrl: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <ImageField
              label="Company Logo (optional)"
              hint="JPG, PNG, WebP or GIF, up to 5 MB."
              image={form.image}
              onChange={(image) => update({ image })}
            />

            {!form.id && currentJobs.length > 0 && (
              <div className="bg-surface border border-border rounded-lg p-3.5 space-y-2.5">
                {currentJobs.map((item) => (
                  <label key={item.id} className="flex items-center gap-2.5 text-xs text-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.leaveIds.includes(item.id)}
                      onChange={(e) =>
                        update({
                          leaveIds: e.target.checked
                            ? [...form.leaveIds, item.id]
                            : form.leaveIds.filter((id) => id !== item.id)
                        })
                      }
                      className="w-4 h-4 accent-[#22D3EE] shrink-0"
                    />
                    I left {item.company} when I started this job
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <h4 className="text-sm font-bold text-green">Positions, newest first</h4>
              <button
                type="button"
                onClick={() => update({ positions: withPromotion(form.positions) })}
                className="px-3 py-1.5 rounded border border-accent/50 text-xs text-accent font-semibold hover:bg-accent/10 transition-colors"
              >
                + Add Promotion
              </button>
            </div>

            {form.positions.map((position, index) => {
              const id = `position-${position.key}`;
              const removeButton = form.positions.length > 1 && (
                <button
                  type="button"
                  onClick={() => update({ positions: form.positions.filter((item) => item !== position) })}
                  aria-label={`Remove position ${position.title}`}
                  className="text-xs text-red hover:underline"
                >
                  Remove
                </button>
              );

              if (!position.isOpen) {
                return (
                  <div
                    key={position.key}
                    className="border border-border rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-text break-words">{position.title}</div>
                      <div className="text-xs text-muted mt-0.5">{formatPeriod(position.start, position.end)}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => updatePosition(index, { isOpen: true })}
                        aria-label={`Edit position ${position.title}`}
                        className="text-xs text-accent hover:underline"
                      >
                        Edit
                      </button>
                      {removeButton}
                    </div>
                  </div>
                );
              }

              return (
                <fieldset key={position.key} className="border border-border rounded-xl p-4 sm:p-5 space-y-4 min-w-0">
                  <legend className="sr-only">{position.title || `Position ${index + 1}`}</legend>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-text">
                      {isCurrent(position) ? 'Current position' : `Position ${form.positions.length - index}`}
                    </span>
                    {removeButton}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor={`${id}-title`} className={labelClass}>
                        Job Title <span className="text-red">*</span>
                      </label>
                      <input
                        id={`${id}-title`}
                        required
                        maxLength={255}
                        placeholder="e.g., Software Engineer"
                        value={position.title}
                        onChange={(e) => updatePosition(index, { title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${id}-type`} className={labelClass}>
                        Employment Type
                      </label>
                      <select
                        id={`${id}-type`}
                        value={position.employment_type}
                        onChange={(e) => updatePosition(index, { employment_type: e.target.value })}
                        className={inputClass}
                      >
                        <option value="">Not shown</option>
                        {EMPLOYMENT_TYPES.map((type) => (
                          <option key={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isCurrent(position)}
                      onChange={(e) => updatePosition(index, { end: e.target.checked ? null : '' })}
                      className="w-4 h-4 accent-[#22D3EE] shrink-0"
                    />
                    I currently work in this position
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <MonthPicker
                      label="Start"
                      value={position.start}
                      onChange={(start) => updatePosition(index, { start })}
                    />
                    {!isCurrent(position) && (
                      <MonthPicker label="End" value={position.end} onChange={(end) => updatePosition(index, { end })} />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor={`${id}-location`} className={labelClass}>
                        Location
                      </label>
                      <input
                        id={`${id}-location`}
                        maxLength={255}
                        placeholder="e.g., Colombo, Sri Lanka"
                        value={position.location}
                        onChange={(e) => updatePosition(index, { location: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${id}-mode`} className={labelClass}>
                        Location Type
                      </label>
                      <select
                        id={`${id}-mode`}
                        value={position.work_mode}
                        onChange={(e) => updatePosition(index, { work_mode: e.target.value })}
                        className={inputClass}
                      >
                        <option value="">Not shown</option>
                        {WORK_MODES.map((mode) => (
                          <option key={mode}>{mode}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`${id}-description`} className={labelClass}>
                      Description
                    </label>
                    <textarea
                      id={`${id}-description`}
                      rows={3}
                      placeholder="What did you work on? What did you achieve?"
                      value={position.description}
                      onChange={(e) => updatePosition(index, { description: e.target.value })}
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <SkillsField
                    id={`${id}-skills`}
                    value={position.skills}
                    onChange={(skills) => updatePosition(index, { skills })}
                    categories={form.skillCategories}
                    onCategoriesChange={(skillCategories) => update({ skillCategories })}
                  />
                </fieldset>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-muted hover:text-text">
                <input
                  type="checkbox"
                  checked={form.postToTimeline}
                  onChange={(e) => update({ postToTimeline: e.target.checked })}
                  className="w-4 h-4 accent-[#22D3EE]"
                />
                Also post the newest position to Timeline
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

      {loading || experiences.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-10 text-center text-sm text-muted">
          {loading ? 'Loading work experience...' : 'No work experience yet. Add your first job or internship.'}
        </div>
      ) : (
        <div className="space-y-4">
          {experiences.map((item) => {
            const { start, end } = getCompanyPeriod(item.positions);
            return (
              <div key={item.id} className="bg-card border border-border rounded-xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image_url && (
                      <img
                        src={resolveMediaUrl(item.image_url)}
                        alt=""
                        className="w-10 h-10 rounded object-contain bg-white border border-border shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-text break-words">{item.company}</h3>
                      <p className="text-xs text-muted mt-0.5">
                        {[formatPeriod(start, end), formatDuration(start, end)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    {!end && (
                      <>
                        <button type="button" onClick={() => handlePromotion(item)} className="text-green hover:underline">
                          + Promotion
                        </button>
                        <button type="button" onClick={() => handleLeave(item)} className="text-yellow hover:underline">
                          I left this job
                        </button>
                      </>
                    )}
                    <button type="button" onClick={() => handleEdit(item)} className="text-accent hover:underline">
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(item)} className="text-red hover:underline">
                      Delete
                    </button>
                  </div>
                </div>
                <ul className="mt-4 pt-4 border-t border-border space-y-2 text-xs">
                  {item.positions.map((position) => (
                    <li key={`${position.start}-${position.title}`} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
                      <span className={isCurrent(position) ? 'text-text font-bold' : 'text-text'}>{position.title}</span>
                      <span className="text-muted">{formatPeriod(position.start, position.end)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
