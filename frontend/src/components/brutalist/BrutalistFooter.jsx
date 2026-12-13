export default function BrutalistFooter({ settings }) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-black text-[#F5F0E6] border-t-4 border-black py-8 font-mono">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs uppercase font-bold tracking-wider">
        <span>© {year} {settings?.owner_name || 'Portfolio'}</span>
        <span className="bg-[#F97316] text-black px-2.5 py-1 border-2 border-[#F5F0E6]">
          Built with React &amp; Tailwind
        </span>
      </div>
    </footer>
  );
}
