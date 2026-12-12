export default function Skills({ skills }) {
  if (!skills || skills.length === 0) return null;

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill.name);
    return acc;
  }, {});

  return (
    <section id="skills" className="py-14 md:py-20 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> skills --list</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">What I work with</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="bg-card border border-border rounded-lg p-5 hover:border-accent/40 transition-colors">
              <h3 className="text-[11px] text-muted uppercase tracking-wider mb-4">
                <span className="text-green mr-1">$</span> {category}
              </h3>
              <div className="flex flex-wrap gap-2">
                {items.map(item => (
                  <span key={item} className="text-[12px] text-accent">
                    <span className="text-muted">[</span>
                    {item}
                    <span className="text-muted">]</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}