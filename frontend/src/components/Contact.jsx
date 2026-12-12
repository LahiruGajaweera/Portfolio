export default function Contact({ settings }) {
  if (!settings) return null;
  const username = settings.owner_name?.toLowerCase().replace(/\s/g, '') || 'lahirugajaweera';

  return (
    <section id="contact" className="py-14 md:py-20 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> contact --init</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Let's work together</h2>
        </div>
        <div className="bg-surface border border-border max-w-3xl w-full rounded-lg overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
            <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
            <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
            <div className="text-[11px] text-muted ml-2 truncate">contact — zsh</div>
          </div>
          <div className="p-5 sm:p-8">
            <div className="text-[12px] sm:text-[13px] text-muted mb-2 break-all">
              <span className="text-green">{username}@uwu</span>:<span className="text-accent">~</span>$ ./send-message
            </div>
            <div className="text-[12px] sm:text-[13px] text-accent mb-6 sm:mb-8">→ choose a channel below <span className="inline-block w-2 h-4 bg-accent ml-1 animate-pulse align-middle" /></div>
            <div className="flex flex-wrap gap-3 sm:gap-4">
              <a href={`mailto:${settings.email}`} className="px-5 py-2.5 rounded bg-accent text-bg font-semibold text-sm hover:bg-[#67E8F9] transition-colors whitespace-nowrap"><span className="opacity-50 mr-1">$</span> email</a>
              <a href={settings.linkedin_url} target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded border border-border text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors whitespace-nowrap"><span className="text-green mr-1">$</span> linkedin</a>
              <a href={settings.github_url} target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded border border-border text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors whitespace-nowrap"><span className="text-green mr-1">$</span> github</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
