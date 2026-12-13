export default function BrutalistAchievements({ achievements }) {
  if (!achievements || achievements.length === 0) return null;

  return (
    <section id="achievements" className="py-14 md:py-20 bg-[#FFF8E7] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
          05 / Achievements
        </div>
        <h2 className="font-display text-4xl sm:text-5xl uppercase mb-8 md:mb-10">THE MILESTONES.</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {achievements.map((item, i) => (
            <div
              key={item.id}
              className="bg-white border-4 border-black p-6 shadow-[6px_6px_0_#000] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span
                    className={`font-mono text-xs font-bold px-2.5 py-0.5 border-2 border-black uppercase ${
                      i % 2 === 0 ? 'bg-[#2563EB] text-white' : 'bg-[#F97316] text-black'
                    }`}
                  >
                    #{String(i + 1).padStart(2, '0')}
                  </span>
                  {item.date_earned && (
                    <span className="font-mono text-xs font-bold bg-[#F5F0E6] border-2 border-black px-2 py-0.5">
                      {new Date(item.date_earned).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-2xl uppercase leading-tight mb-2">
                  {item.title}
                </h3>
                <p className="text-sm font-medium leading-relaxed">{item.description}</p>
              </div>

              {item.url && (
                <div className="pt-3 border-t-4 border-black">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]"
                  >
                    View Details →
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
