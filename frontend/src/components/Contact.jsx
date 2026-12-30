import { useState } from 'react';
import { sendMessage } from '../api';
import { hasValidUrl } from '../utils/site';
import Form from './Form';

export default function Contact({ settings }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  if (!settings) return null;
  const username = settings.owner_name?.toLowerCase().replace(/\s/g, '') || 'lahirugajaweera';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setStatus({ type: '', text: '' });

    try {
      const res = await sendMessage({ name, email, message });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setStatus({
          type: 'success',
          text: "Message transmitted! Thanks for reaching out — I'll get back to you soon."
        });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setStatus({
          type: 'error',
          text: data.error || 'Failed to send message. Please try again.'
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error. Please try again or reach out via email.'
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> contact --init</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Let's work together</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Direct Channels Terminal */}
          <div className="lg:col-span-5 bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80 shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <div className="text-[11px] text-muted ml-2 truncate">channels — zsh</div>
            </div>

            <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="text-[12px] sm:text-[13px] text-muted mb-2 break-all">
                  <span className="text-green">{username}@uwu</span>:<span className="text-accent">~</span>$ ./connect
                </div>
                <div className="text-[12px] sm:text-[13px] text-accent mb-5">
                  → direct links <span className="inline-block w-2 h-4 bg-accent ml-1 animate-pulse align-middle" />
                </div>

                <div className="space-y-3">
                  {settings.email && (
                    <a
                      href={`mailto:${settings.email}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-accent text-bg font-semibold text-sm hover:bg-[#67E8F9] transition-colors"
                    >
                      <span className="truncate">
                        <span className="opacity-60 mr-1.5">$</span>email
                        <span className="font-normal opacity-80 ml-2 text-xs hidden sm:inline">
                          ({settings.email})
                        </span>
                      </span>
                      <span className="shrink-0">↗</span>
                    </a>
                  )}

                  {hasValidUrl(settings.linkedin_url) && (
                    <a
                      href={settings.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-border bg-bg/40 text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors"
                    >
                      <span>
                        <span className="text-green mr-1.5">$</span>linkedin
                      </span>
                      <span className="text-muted text-xs shrink-0">profile ↗</span>
                    </a>
                  )}

                  {hasValidUrl(settings.github_url) && (
                    <a
                      href={settings.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-border bg-bg/40 text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors"
                    >
                      <span>
                        <span className="text-green mr-1.5">$</span>github
                      </span>
                      <span className="text-muted text-xs shrink-0">repos ↗</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="pt-5 border-t border-border space-y-2 text-[12px] text-muted">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-green">status:</span>
                  <span className="inline-flex items-center gap-1.5 text-text">
                    <span className="w-2 h-2 rounded-full bg-green animate-pulse" />
                    available for work
                  </span>
                </div>
                {settings.location && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-green">location:</span>
                    <span className="text-text">{settings.location}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Contact Form Terminal */}
          <div className="lg:col-span-7 bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80 shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <div className="text-[11px] text-muted ml-2 truncate">send-message — zsh</div>
            </div>

            <div className="p-5 sm:p-7 flex-1 flex flex-col">
              <div className="text-[12px] sm:text-[13px] text-muted mb-5 break-words">
                <span className="text-green">{username}@uwu</span>:<span className="text-accent">~</span>$ ./send-message --interactive
              </div>

              <Form onSubmit={handleSubmit} onInvalid={(text) => setStatus({ type: 'error', text })} className="flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                        <span className="text-green">$</span> name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-bg border border-border rounded px-3.5 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent transition-colors"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                        <span className="text-green">$</span> email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={255}
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-bg border border-border rounded px-3.5 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-[11px] text-muted uppercase tracking-wider mb-1.5">
                      <span className="text-green">$</span> message
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={4}
                      placeholder="Write your message here..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-bg border border-border rounded px-3.5 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-accent transition-colors resize-y"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  {status.text && (
                    <div
                      role="status"
                      className={`text-xs px-3.5 py-2.5 rounded border ${
                        status.type === 'success'
                          ? 'bg-green/10 border-green/40 text-green'
                          : 'bg-red/10 border-red/40 text-red'
                      }`}
                    >
                      {status.type === 'success' ? '✓ ' : '✗ '}
                      {status.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={sending}
                    className="px-5 py-2.5 rounded bg-accent text-bg font-semibold text-sm hover:bg-[#67E8F9] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="opacity-50 mr-1">$</span>
                    {sending ? 'transmitting...' : './submit-message'}
                  </button>
                </div>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
