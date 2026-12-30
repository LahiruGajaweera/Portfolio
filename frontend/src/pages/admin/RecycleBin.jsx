import { useEffect, useState } from 'react';
import { adminFetch, getRecycleBin } from '../../api';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import StatusBanner from '../../components/admin/StatusBanner';
import { API_URL } from '../../utils/site';

const TYPE_LABELS = {
  project: 'Project',
  experience: 'Experience',
  education: 'Education',
  skill: 'Skill',
  certification: 'Certification',
  achievement: 'Achievement',
  timeline_post: 'Timeline post',
  message: 'Message'
};

export default function RecycleBin() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const loadItems = async () => {
    try {
      const data = await getRecycleBin();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load the Recycle Bin.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  // Sends the request, reloads the list and returns the response data, or null after showing the error
  const send = async (path, method, errorText) => {
    setBusy(true);
    setStatus({ type: '', text: '' });
    const res = await adminFetch(`${API_URL}/api/recycle-bin${path}`, { method }).catch(() => null);
    const data = (await res?.json().catch(() => null)) ?? {};
    await loadItems();
    setBusy(false);
    if (res?.ok) return data;
    setStatus({ type: 'error', text: data.error || errorText });
    return null;
  };

  const handleRestore = async (item) => {
    const data = await send(`/${item.id}/restore`, 'POST', `Failed to restore "${item.title}".`);
    if (!data) return;
    if (item.item_type === 'message') window.dispatchEvent(new Event('messages-updated'));
    setStatus({
      type: 'success',
      text: `"${item.title}" restored.${
        data.favourite_removed ? ' It is no longer a favourite, because you already have 3.' : ''
      }`
    });
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: `Delete "${item.title}" forever?`,
      text: 'It will be deleted together with its images. You cannot undo this.',
      action: 'Delete forever'
    });
    if (!ok) return;
    const data = await send(`/${item.id}`, 'DELETE', `Failed to delete "${item.title}".`);
    if (data) setStatus({ type: 'success', text: `"${item.title}" deleted forever.` });
  };

  const handleEmpty = async () => {
    const ok = await confirm({
      title: 'Empty the Recycle Bin?',
      text: 'Everything in the Recycle Bin will be deleted together with its images. You cannot undo this.',
      action: 'Empty bin'
    });
    if (!ok) return;
    const data = await send('', 'DELETE', 'Failed to empty the Recycle Bin.');
    if (data) setStatus({ type: 'success', text: 'Recycle Bin emptied.' });
  };

  return (
    <div className="w-full space-y-6">
      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Recycle Bin</h2>
          <p className="text-xs text-muted mt-1">Deleted items stay here until you restore them or delete them forever.</p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={handleEmpty}
            disabled={busy}
            className="px-4 py-2 rounded border border-red/60 text-red text-sm font-bold hover:bg-red/10 transition-colors disabled:opacity-60"
          >
            Empty bin
          </button>
        )}
      </div>

      {loading || items.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-10 text-center text-sm text-muted">
          {loading ? 'Loading Recycle Bin...' : 'The Recycle Bin is empty.'}
        </div>
      ) : (
        <ul className="bg-card border border-border rounded-lg divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <div className="flex-1 basis-60 min-w-0">
                <div className="text-sm font-bold text-text break-words">
                  {item.item_type === 'message' ? `From ${item.title}` : item.title}
                </div>
                <div className="text-xs text-muted mt-1">
                  <span className="text-accent">{TYPE_LABELS[item.item_type]}</span> · deleted{' '}
                  {new Date(item.deleted_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
              <div className="flex items-center gap-5 text-sm">
                <button
                  type="button"
                  onClick={() => handleRestore(item)}
                  disabled={busy}
                  className="text-green hover:underline disabled:opacity-60"
                >
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  disabled={busy}
                  className="text-red hover:underline disabled:opacity-60"
                >
                  Delete forever
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
