import { useEffect, useState } from 'react';
import { adminFetch, getMessages } from '../../api';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import StatusBanner from '../../components/admin/StatusBanner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function ManageMessages() {
  const confirm = useConfirm();
  const [status, setStatus] = useState({ type: '', text: '' });
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadMessages = async () => {
    try {
      const data = await getMessages();
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', text: 'Failed to load messages.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const handleToggleRead = async (msg) => {
    const res = await adminFetch(`${API_URL}/api/messages/${msg.id}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_read: !Boolean(msg.is_read) })
    }).catch(() => null);
    if (res?.ok) {
      await loadMessages();
      window.dispatchEvent(new Event('messages-updated'));
    } else {
      setStatus({ type: 'error', text: 'Failed to update message.' });
    }
  };

  const handleDelete = async ({ id, name }) => {
    const ok = await confirm({
      title: `Delete the message from ${name}?`,
      text: 'You can restore it from the Recycle Bin.',
      action: 'Delete'
    });
    if (!ok) return;
    const res = await adminFetch(`${API_URL}/api/messages/${id}`, {
      method: 'DELETE'
    }).catch(() => null);
    if (res?.ok) {
      await loadMessages();
      window.dispatchEvent(new Event('messages-updated'));
      setStatus({ type: 'success', text: 'Message moved to the Recycle Bin.' });
    } else {
      setStatus({ type: 'error', text: 'Failed to delete message.' });
    }
  };

  const unreadCount = messages.filter((m) => !Boolean(m.is_read)).length;
  const displayed =
    filter === 'unread' ? messages.filter((m) => !Boolean(m.is_read)) : messages;

  return (
    <div className="w-full space-y-6">
      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-accent">Messages</h2>
          <p className="text-xs text-muted mt-1">
            Unread messages:{' '}
            <span className={unreadCount > 0 ? 'text-yellow font-bold' : 'text-green font-bold'}>
              {unreadCount}
            </span>
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${
              filter === 'all' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
            }`}
          >
            All ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${
              filter === 'unread' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center text-sm text-muted">
          Loading messages...
        </div>
      ) : displayed.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-10 text-center text-sm text-muted">
          {filter === 'unread' ? 'No unread messages.' : 'No messages received yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((msg) => {
            const isRead = Boolean(msg.is_read);
            return (
              <div
                key={msg.id}
                className={`bg-card border rounded-xl p-5 transition-colors ${
                  isRead ? 'border-border' : 'border-accent/60 shadow-[0_0_20px_rgba(34,211,238,0.08)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-text">{msg.name}</h3>
                      {!isRead && (
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-accent/15 border border-accent/40 text-accent">
                          Unread
                        </span>
                      )}
                    </div>
                    <a
                      href={`mailto:${msg.email}`}
                      className="text-xs text-accent hover:underline break-all"
                    >
                      {msg.email}
                    </a>
                  </div>

                  <span className="text-[11px] text-muted whitespace-nowrap">
                    {msg.created_at ? new Date(msg.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                  </span>
                </div>

                <p className="text-sm text-text/90 whitespace-pre-wrap leading-relaxed bg-surface border border-border rounded-lg p-4 mb-4">
                  {msg.message}
                </p>

                <div className="flex flex-wrap items-center justify-end gap-3 text-xs">
                  <a
                    href={`mailto:${msg.email}?subject=${encodeURIComponent('Re: Portfolio Contact')}`}
                    className="px-3 py-1.5 rounded bg-surface border border-border text-text hover:border-accent hover:text-accent transition-colors"
                  >
                    Reply via Email ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => handleToggleRead(msg)}
                    className="px-3 py-1.5 rounded bg-surface border border-border text-muted hover:border-accent hover:text-accent transition-colors"
                  >
                    {isRead ? 'Mark Unread' : 'Mark as Read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg)}
                    className="px-3 py-1.5 rounded bg-surface border border-border text-red hover:border-red transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
