export default function BrutalistNavbar() {
  return (
    <nav className="sticky top-0 z-50 bg-[#F5F0E6] border-b-4 border-black font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-3">
        <div className="font-display text-sm sm:text-xl bg-black text-[#F5F0E6] px-2.5 sm:px-3 py-1 tracking-tight truncate">
          LAHIRU GAJAWEERA
        </div>
        <div className="flex gap-0 border-4 border-black bg-white shadow-[4px_4px_0_#000] shrink-0">
          <a href="#skills" className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-mono font-bold uppercase border-r-4 border-black hover:bg-[#2563EB] hover:text-white transition-colors">Skills</a>
          <a href="#projects" className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-mono font-bold uppercase hover:bg-[#2563EB] hover:text-white transition-colors">Projects</a>
        </div>
      </div>
    </nav>
  );
}