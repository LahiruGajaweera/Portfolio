const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function BrutalistHero({ settings }) {
  if (!settings) return null;

  const cvHref = settings.cv_url
    ? settings.cv_url.startsWith('/')
      ? `${API_URL}${settings.cv_url}`
      : settings.cv_url
    : '#';

  return (
    <header className="bg-[#F5F0E6] text-black pt-12 pb-16 md:pt-20 md:pb-24 font-sans relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col md:flex-row gap-10 lg:gap-16 items-center justify-between">
        
        <div className="flex-1 min-w-0 w-full">
          <div className="inline-block bg-[#F97316] text-black font-mono text-xs font-bold px-3 py-1 border-4 border-black shadow-[4px_4px_0_#000] uppercase tracking-widest mb-6 sm:mb-8 transform -rotate-2">
            ● Available for Internship
          </div>
          
          <h1 className="font-display text-4xl sm:text-6xl lg:text-8xl uppercase leading-[0.9] tracking-tighter mb-6 sm:mb-8">
            I BUILD<br/>
            <span className="bg-[#2563EB] text-white px-2 inline-block border-4 border-black shadow-[6px_6px_0_#000] my-2 transform -rotate-1">
              SOFTWARE
            </span><br/>
            THAT<br/>
            <span className="bg-[#F97316] text-black px-2 inline-block border-4 border-black shadow-[6px_6px_0_#000] mt-2 transform rotate-1">
              WORKS.
            </span>
          </h1>

          <p className="text-base sm:text-lg font-medium max-w-2xl bg-white p-4 border-4 border-black shadow-[4px_4px_0_#000] mb-8">
            I'm {settings.owner_name} — an undergraduate in <strong className="bg-black text-white px-1">{settings.degree}</strong> at {settings.university}.
          </p>

          <div className="flex flex-wrap gap-3 sm:gap-4">
            <a href="#projects" className="bg-[#2563EB] text-white font-mono font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all">
              View Projects
            </a>
            <a
              href={cvHref}
              target={settings.cv_url ? '_blank' : undefined}
              rel={settings.cv_url ? 'noreferrer' : undefined}
              className="bg-white text-black font-mono font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all"
            >
              Download CV
            </a>
          </div>
        </div>

        {/* Brutalist Profile Picture (Polaroid Style) */}
        {settings.avatar_url && (
          <div className="w-64 h-72 bg-white p-3 pb-12 border-4 border-black shadow-[8px_8px_0_#000] transform rotate-3 hover:rotate-0 transition-transform duration-300 relative shrink-0">
            <img 
              src={`${API_URL}${settings.avatar_url}`} 
              alt={settings.owner_name} 
              className="w-full h-full object-cover border-2 border-black" 
            />
            <div className="absolute bottom-3 left-0 w-full text-center font-display uppercase tracking-widest text-sm">
              {settings.owner_name}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}