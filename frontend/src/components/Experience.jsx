import { formatDuration, formatPeriod, getCompanyPeriod } from '../utils/experience';
import { hasValidUrl, resolveMediaUrl } from '../utils/site';

const joinDetails = (...parts) => parts.filter(Boolean).join(' · ');

export default function Experience({ experiences }) {
  if (!experiences || experiences.length === 0) return null;

  return (
    <section id="experience" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> history --jobs</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Work Experience</h2>
        </div>

        <div className="space-y-5">
          {experiences.map(({ id, company, company_url, image_url, positions }) => {
            const { start, end } = getCompanyPeriod(positions);
            return (
              <article key={id} className="bg-card border border-border rounded-lg p-5 sm:p-6">
                <div className="flex items-center gap-4">
                  {image_url ? (
                    <img
                      src={resolveMediaUrl(image_url)}
                      alt=""
                      className="w-12 h-12 rounded-lg object-contain bg-white border border-border shrink-0"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-12 h-12 rounded-lg bg-surface border border-border shrink-0 flex items-center justify-center text-lg font-bold text-accent"
                    >
                      {company.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-text break-words">
                      {hasValidUrl(company_url) ? (
                        <a href={company_url} target="_blank" rel="noreferrer" className="hover:text-accent transition-colors">
                          {company} <span className="text-xs text-muted">↗</span>
                        </a>
                      ) : (
                        company
                      )}
                    </h3>
                    <p className="text-[12px] text-muted">{formatDuration(start, end)}</p>
                  </div>
                </div>

                <ol className="mt-5 ml-[23px] border-l border-border space-y-6">
                  {positions.map((position) => (
                    <li key={`${position.start}-${position.title}`} className="relative pl-7 sm:pl-10">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[6px] top-1.5 w-[11px] h-[11px] rounded-full border-2 ${
                          position.end ? 'bg-card border-muted' : 'bg-green border-green'
                        }`}
                      />
                      <h4 className="text-[15px] font-bold text-text break-words">{position.title}</h4>
                      <p className="text-[12px] text-accent mt-1">
                        {joinDetails(formatPeriod(position.start, position.end), formatDuration(position.start, position.end))}
                      </p>
                      {(position.employment_type || position.location || position.work_mode) && (
                        <p className="text-[12px] text-muted mt-1">
                          {joinDetails(position.employment_type, position.location, position.work_mode)}
                        </p>
                      )}
                      {position.description && (
                        <p className="text-[13px] text-muted leading-relaxed whitespace-pre-line mt-2 max-w-3xl">
                          {position.description}
                        </p>
                      )}
                      {position.skills?.length > 0 && (
                        <p className="flex flex-wrap gap-x-2 gap-y-1 mt-2.5 text-[12px] text-accent">
                          {position.skills.map((skill) => (
                            <span key={skill}>[{skill}]</span>
                          ))}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
