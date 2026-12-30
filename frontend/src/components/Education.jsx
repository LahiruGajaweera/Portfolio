import { formatPeriod, thisMonth } from '../utils/experience';
import { hasValidUrl, resolveMediaUrl } from '../utils/site';

export default function Education({ educations }) {
  if (!educations || educations.length === 0) return null;

  return (
    <section id="education" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> history --education</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Education</h2>
        </div>

        <div className="space-y-5">
          {educations.map((item) => (
            <article key={item.id} className="bg-card border border-border rounded-lg p-5 sm:p-6 flex items-start gap-4">
              {item.image_url ? (
                <img
                  src={resolveMediaUrl(item.image_url)}
                  alt=""
                  className="w-12 h-12 rounded-lg object-contain bg-white border border-border shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-12 h-12 rounded-lg bg-surface border border-border shrink-0 flex items-center justify-center text-lg font-bold text-accent"
                >
                  {item.school.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-text break-words">
                  {hasValidUrl(item.school_url) ? (
                    <a href={item.school_url} target="_blank" rel="noreferrer" className="hover:text-accent transition-colors">
                      {item.school} <span className="text-xs text-muted">↗</span>
                    </a>
                  ) : (
                    item.school
                  )}
                </h3>
                {(item.degree || item.field_of_study) && (
                  <p className="text-[14px] text-text mt-1 break-words">
                    {[item.degree, item.field_of_study].filter(Boolean).join(', ')}
                  </p>
                )}
                <p className="text-[12px] text-accent mt-1">
                  {formatPeriod(item.start_month, item.end_month)}
                  {item.end_month > thisMonth() && ' (expected)'}
                </p>
                {item.grade && <p className="text-[12px] text-muted mt-1">Grade: {item.grade}</p>}
                {item.description && (
                  <p className="text-[13px] text-muted leading-relaxed whitespace-pre-line mt-2 max-w-3xl">
                    {item.description}
                  </p>
                )}
                {item.skills?.length > 0 && (
                  <p className="flex flex-wrap gap-x-2 gap-y-1 mt-2.5 text-[12px] text-accent">
                    {item.skills.map((skill) => (
                      <span key={skill}>[{skill}]</span>
                    ))}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
