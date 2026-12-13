import { useState } from 'react';
import { sendMessage } from '../../api';

export default function BrutalistContact({ settings }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  if (!settings) return null;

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
          text: "Message sent! I'll get back to you soon."
        });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setStatus({
          type: 'error',
          text: data.error || 'Failed to send message.'
        });
      }
    } catch {
      setStatus({
        type: 'error',
        text: 'Network error. Please try email instead.'
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className="py-14 md:py-20 bg-[#F5F0E6] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
          06 / Contact
        </div>
        <h2 className="font-display text-4xl sm:text-5xl uppercase mb-8 md:mb-10">
          LET&apos;S WORK TOGETHER.
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Direct Channels */}
          <div className="lg:col-span-5 bg-white border-4 border-black p-6 sm:p-8 shadow-[8px_8px_0_#000] flex flex-col justify-between gap-6">
            <div>
              <div className="inline-block bg-[#F97316] border-2 border-black px-3 py-1 font-mono text-xs font-bold uppercase mb-5">
                Direct Channels
              </div>

              <div className="space-y-3">
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-[#2563EB] text-white font-mono text-xs sm:text-sm font-bold uppercase border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-0.5 hover:shadow-none transition-all"
                >
                  <span className="truncate">Email ({settings.email})</span>
                  <span>→</span>
                </a>
                {settings.linkedin_url && (
                  <a
                    href={settings.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F5F0E6] text-black font-mono text-xs sm:text-sm font-bold uppercase border-4 border-black shadow-[4px_4px_0_#000] hover:bg-black hover:text-white transition-colors"
                  >
                    <span>LinkedIn</span>
                    <span>→</span>
                  </a>
                )}
                {settings.github_url && (
                  <a
                    href={settings.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F5F0E6] text-black font-mono text-xs sm:text-sm font-bold uppercase border-4 border-black shadow-[4px_4px_0_#000] hover:bg-black hover:text-white transition-colors"
                  >
                    <span>GitHub</span>
                    <span>→</span>
                  </a>
                )}
              </div>
            </div>

            <div className="pt-4 border-t-4 border-black font-mono text-xs font-bold space-y-1.5">
              <div className="flex justify-between">
                <span>STATUS:</span>
                <span className="bg-[#4ADE80] px-2 border-2 border-black">AVAILABLE</span>
              </div>
              {settings.location && (
                <div className="flex justify-between">
                  <span>LOCATION:</span>
                  <span>{settings.location.toUpperCase()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Message Form */}
          <div className="lg:col-span-7 bg-white border-4 border-black p-6 sm:p-8 shadow-[8px_8px_0_#000] flex flex-col">
            <div className="inline-block bg-black text-white px-3 py-1 font-mono text-xs font-bold uppercase mb-5 self-start">
              Send a Message
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase mb-1.5">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#F5F0E6] border-4 border-black p-3 font-mono text-sm focus:outline-none focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={255}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#F5F0E6] border-4 border-black p-3 font-mono text-sm focus:outline-none focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-xs font-bold uppercase mb-1.5">
                    Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Write your message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full bg-[#F5F0E6] border-4 border-black p-3 font-mono text-sm focus:outline-none focus:bg-white resize-y"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {status.text && (
                  <div
                    role="status"
                    className={`font-mono text-xs font-bold p-3 border-4 border-black ${
                      status.type === 'success' ? 'bg-[#4ADE80] text-black' : 'bg-[#F87171] text-black'
                    }`}
                  >
                    {status.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="bg-[#F97316] text-black font-mono font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all disabled:opacity-60"
                >
                  {sending ? 'Sending...' : 'Send Message →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
