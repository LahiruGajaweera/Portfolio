export default function BrutalistSkills({ skills }) {
  if (!skills || skills.length === 0) return null;

  const grouped = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill.name);
    return acc;
  }, {});

  return (
    <section id="skills" className="py-14 md:py-20 bg-[#F5F0E6] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
          01 / Skills
        </div>
        <h2 className="font-display text-4xl sm:text-5xl uppercase mb-8 md:mb-10">THE TOOLS.</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="bg-white border-4 border-black p-5 shadow-[6px_6px_0_#000]">
              <h3 className="font-display text-lg uppercase border-b-4 border-black pb-2 mb-4">{category}</h3>
              <div className="flex flex-wrap gap-2">
                {items.map(item => (
                  <span key={item} className="font-mono text-xs font-bold bg-[#F5F0E6] border-2 border-black px-2 py-1">
                    {item}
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