import { formatDate, hasValidUrl } from '../utils/site';

export default function Achievements({ achievements }) {
  if (!achievements || achievements.length === 0) return null;
  return (
    <section id="achievements" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> achievements --list</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Achievements</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {achievements.map(item => (
            <div key={item.id} className="bg-card border border-border rounded-lg p-5 hover:border-accent/40 transition-colors">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-4 mb-2">
                <h3 className="text-lg font-bold text-text">{item.title}</h3>
                <span className="text-[12px] text-accent whitespace-nowrap shrink-0">
                  {item.date_earned ? formatDate(item.date_earned) : ''}
                </span>
              </div>
              <p className="text-[13px] text-muted mb-2">{item.description}</p>
              {hasValidUrl(item.url) && <a href={item.url} target="_blank" rel="noreferrer" className="text-[12px] text-accent hover:underline">[ View Link ↗ ]</a>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
