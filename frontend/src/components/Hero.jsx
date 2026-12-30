import { countVisit } from '../api';
import { hasValidUrl, resolveMediaUrl } from '../utils/site';

export default function Hero({ settings, children }) {
  if (!settings) return null;

  const username = settings.owner_name?.toLowerCase().replace(/\s/g, '') || 'lahirugajaweera';
  const initials = (settings.owner_name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const showCv = hasValidUrl(settings.cv_url);
  const cvHref = resolveMediaUrl(settings.cv_url);
  const avatarHref = resolveMediaUrl(settings.avatar_url);

  return (
    <header className="pt-12 pb-14 sm:pt-16 sm:pb-16 md:pt-24 md:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-10 lg:gap-16">
        
        {/* Text Side */}
        <div className="flex-1 min-w-0 w-full">
          <div className="text-[12px] sm:text-[13px] text-muted mb-3 sm:mb-4 break-all">
            <span className="text-green">{username}@uwu</span>:
            <span className="text-accent">~</span>
            <span className="ml-1">$ whoami</span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tighter mb-4 break-words">
            <span className="text-accent drop-shadow-[0_0_15px_rgba(34,211,238,0.4)]">
              {settings.owner_name}
            </span>
            <span className="inline-block w-2.5 sm:w-3 h-6 sm:h-8 lg:h-10 bg-accent ml-2 animate-pulse align-middle" />
          </h1>

          <div className="text-[12px] sm:text-[13px] text-muted mb-2 mt-6 sm:mt-10 break-all">
            <span className="text-green">{username}@uwu</span>:
            <span className="text-accent">~</span>
            <span className="ml-1">$ cat role.txt</span>
          </div>

          <p className="text-muted mb-6 sm:mb-8 text-[14px] sm:text-[15px]">
            <span className="text-accent mr-2">→</span>
            {settings.role_title}
          </p>

          {settings.hero_headline && (
            <p className="text-text text-lg sm:text-xl font-bold mb-3 max-w-2xl">{settings.hero_headline}</p>
          )}

          <p className="text-muted max-w-2xl text-[13px] sm:text-[14px] leading-relaxed mb-8 sm:mb-10">
            {settings.hero_subline}
          </p>

          <div className="flex flex-wrap gap-3 sm:gap-4">
            <a
              href="#projects"
              className="px-5 py-2.5 rounded bg-accent text-bg font-semibold text-sm hover:bg-[#67E8F9] transition-colors whitespace-nowrap"
            >
              <span className="opacity-50 mr-1">$</span> ./projects
            </a>
            {showCv && (
              <a
                href={cvHref}
                onClick={() => countVisit('cv_download')}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded border border-border text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
              >
                <span className="text-green mr-1">$</span> ./download-cv
              </a>
            )}
            <a
              href="#contact"
              className="px-5 py-2.5 rounded border border-border text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
            >
              <span className="text-green mr-1">$</span> ./contact
            </a>
          </div>
        </div>

        {/* Image Side */}
        <div className="w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-80 lg:h-80 shrink-0 relative">
          <div className="absolute inset-0 bg-accent rounded-lg transform rotate-3 opacity-20 animate-pulse" />
          <div className="absolute inset-0 bg-surface border-2 border-accent rounded-lg overflow-hidden shadow-[0_0_30px_rgba(34,211,238,0.15)]">
            {avatarHref ? (
              <img
                src={avatarHref}
                alt={settings.owner_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center">
                <span className="text-5xl sm:text-6xl font-bold text-accent">{initials || '>_'}</span>
              </div>
            )}
          </div>
        </div>

      </div>

      {children && <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 md:mt-16">{children}</div>}
    </header>
  );
}
