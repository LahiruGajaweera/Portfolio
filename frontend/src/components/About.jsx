export default function About({ settings }) {
  if (!settings) return null;

  const hasAbout =
    settings.bio || settings.university || settings.degree || settings.location;
  if (!hasAbout) return null;

  const username = settings.owner_name?.toLowerCase().replace(/\s/g, '') || 'lahirugajaweera';

  return (
    <section id="about" className="py-14 md:py-20 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2">
          <span className="text-green">&gt;</span> cat about.md
        </div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">About Me</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Bio Terminal Card */}
          <div className="lg:col-span-7 bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
              <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <div className="text-[11px] text-muted ml-2 truncate">bio.md — zsh</div>
            </div>
            <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-[12px] sm:text-[13px] text-muted mb-3">
                  <span className="text-green">{username}@uwu</span>:
                  <span className="text-accent">~</span>$ cat bio.md
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-text mb-3">
                  {settings.hero_headline}
                </h3>
                <p className="text-[13px] sm:text-[14px] text-muted leading-relaxed whitespace-pre-line">
                  {settings.bio || settings.hero_subline}
                </p>
              </div>
              {settings.role_title && (
                <div className="pt-4 border-t border-border text-xs text-muted">
                  <span className="text-green">current_focus:</span>{' '}
                  <span className="text-accent">{settings.role_title}</span>
                </div>
              )}
            </div>
          </div>

          {/* Education & Profile Details Terminal Card */}
          <div className="lg:col-span-5 bg-surface border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
              <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <div className="text-[11px] text-muted ml-2 truncate">education.json — zsh</div>
            </div>
            <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between">
              <div className="text-[12px] sm:text-[13px] text-muted mb-4">
                <span className="text-green">{username}@uwu</span>:
                <span className="text-accent">~</span>$ jq . education.json
              </div>

              <div className="bg-bg border border-border rounded-lg p-4 text-[12px] sm:text-[13px] space-y-2.5 font-mono flex-1 flex flex-col justify-center">
                {settings.degree && (
                  <div>
                    <span className="text-accent">"degree"</span>:{' '}
                    <span className="text-green">"{settings.degree}"</span>
                  </div>
                )}
                {settings.university && (
                  <div>
                    <span className="text-accent">"university"</span>:{' '}
                    <span className="text-text">"{settings.university}"</span>
                  </div>
                )}
                {settings.location && (
                  <div>
                    <span className="text-accent">"location"</span>:{' '}
                    <span className="text-yellow">"{settings.location}"</span>
                  </div>
                )}
                {settings.email && (
                  <div className="break-all">
                    <span className="text-accent">"email"</span>:{' '}
                    <span className="text-text">"{settings.email}"</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
