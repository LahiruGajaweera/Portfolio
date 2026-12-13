import { useState } from 'react';

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const links = [
    { href: '#about', label: 'about' },
    { href: '#skills', label: 'skills' },
    { href: '#projects', label: 'projects' },
    { href: '#certifications', label: 'certs' },
    { href: '#achievements', label: 'achievements' },
    { href: '#contact', label: 'contact' }
  ];

  return (
    <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-4">
        <a href="#" className="font-semibold text-sm truncate min-w-0">
          <span className="text-green">$</span>
          <span className="text-accent">~/lahiru-gajaweera</span>
        </a>

        {/* Desktop Links */}
        <div className="hidden sm:flex items-center gap-5 md:gap-6 text-[13px] shrink-0">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-muted hover:text-accent transition-colors whitespace-nowrap"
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
          className="sm:hidden p-2 rounded border border-border text-accent hover:border-accent transition-colors shrink-0"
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
        <div className="sm:hidden border-t border-border bg-bg/95 px-4 py-3 flex flex-col gap-2 text-[13px]">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="py-1.5 text-muted hover:text-accent transition-colors"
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
