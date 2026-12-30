import { useEffect, useState } from 'react';

export default function Navbar({ settings, sections }) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState('');

  const homeName = (settings?.owner_name || 'portfolio').toLowerCase().trim().replace(/\s+/g, '-');

  // Sections without content are not on the page, so they get no link
  const links = [
    { href: '#about', label: 'about' },
    { href: '#experience', label: 'experience' },
    { href: '#education', label: 'education' },
    { href: '#skills', label: 'skills' },
    { href: '#projects', label: 'projects' },
    { href: '#timeline', label: 'timeline' },
    { href: '#certifications', label: 'certs' },
    { href: '#achievements', label: 'achievements' },
    { href: '#contact', label: 'contact' }
  ].filter((link) => sections[link.label] !== false);

  // Highlights the section that is currently near the top third of the screen
  const ids = links.map((link) => link.href.slice(1)).join(',');
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const sections = ids.split(',').map((id) => document.getElementById(id)).filter(Boolean);
      const page = document.documentElement;
      const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= page.scrollHeight - 2;
      const current = atBottom
        ? sections.at(-1)
        : sections.findLast((el) => el.getBoundingClientRect().top <= window.innerHeight * 0.35);
      setActiveId(current?.id || '');
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  const linkState = (link) => {
    const isActive = link.href === `#${activeId}`;
    return {
      'aria-current': isActive ? 'true' : undefined,
      color: isActive ? 'text-accent font-bold' : 'text-muted hover:text-accent'
    };
  };

  return (
    <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-4">
        <a href="#" className="font-semibold text-sm truncate min-w-0">
          <span className="text-green">$</span>
          <span className="text-accent">~/{homeName}</span>
        </a>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-6 text-[13px] shrink-0">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={linkState(link)['aria-current']}
              className={`${linkState(link).color} transition-colors whitespace-nowrap`}
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          className="lg:hidden p-2 rounded border border-border text-accent hover:border-accent transition-colors shrink-0"
        >
          {open ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="lg:hidden border-t border-border bg-bg/95 px-4 py-3 flex flex-col gap-2 text-[13px]">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              aria-current={linkState(link)['aria-current']}
              className={`py-1.5 ${linkState(link).color} transition-colors`}
            >
              <span className="text-green mr-2">&gt;</span>
              {link.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
