export default function Footer({ settings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border py-6 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-[12px] text-muted">
        <span className="text-green">$</span> echo "© {year} {settings?.owner_name || 'Portfolio'} — Built with <span className="text-accent">React</span> & <span className="text-accent">Tailwind</span>"
      </div>
    </footer>
  );
}
