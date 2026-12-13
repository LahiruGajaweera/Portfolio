import { useState } from 'react';

export default function BrutalistNavbar({ settings }) {
  const [open, setOpen] = useState(false);
  const brand = (settings?.owner_name || 'Lahiru Gajaweera').toUpperCase();

  const links = [
    { href: '#skills', label: 'Skills' },
    { href: '#projects', label: 'Projects' },
    { href: '#certifications', label: 'Certs' },
    { href: '#achievements', label: 'Awards' },
    { href: '#contact', label: 'Contact' }
  ];

  return (
    <nav className="sticky top-0 z-50 bg-[#F5F0E6] border-b-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-3">
        <a
          href="#"
          className="font-display text-sm sm:text-xl bg-black text-[#F5F0E6] px-2.5 sm:px-3 py-1 tracking-tight truncate"
        >
          {brand}
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex gap-0 border-4 border-black bg-white shadow-[4px_4px_0_#000] shrink-0">
          {links.map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              className={`px-3.5 py-2 text-xs font-mono font-bold uppercase hover:bg-[#2563EB] hover:text-white transition-colors ${
                idx < links.length - 1 ? 'border-r-4 border-black' : ''
              }`}
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          className="md:hidden bg-white border-4 border-black px-3 py-1.5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0_#000] active:translate-y-0.5 active:shadow-none"
        >
          {open ? '✕ Close' : '☰ Menu'}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {open && (
        <div className="md:hidden border-t-4 border-black bg-white px-4 py-3 flex flex-col gap-2">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-3 py-2 border-2 border-black bg-[#F5F0E6] font-mono text-xs font-bold uppercase hover:bg-[#2563EB] hover:text-white transition-colors"
            >
              → {link.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
