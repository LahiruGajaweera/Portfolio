import { formatDate, hasValidUrl } from '../utils/site';

export default function Certifications({ certifications }) {
  if (!certifications || certifications.length === 0) return null;
  return (
    <section id="certifications" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> certs --list</div>
        <div className="flex items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">Certifications</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certifications.map(cert => (
            <div key={cert.id} className="bg-card border border-border rounded-lg p-5 hover:border-accent/40 transition-colors flex flex-col sm:flex-row justify-between items-start gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-text mb-1">{cert.title}</h3>
                <p className="text-[13px] text-accent mb-2">{cert.issuer}</p>
                {cert.date_earned && (
                  <p className="text-[12px] text-muted">Issued: {formatDate(cert.date_earned)}</p>
                )}
              </div>
              {hasValidUrl(cert.credential_url) && (
                <a href={cert.credential_url} target="_blank" rel="noreferrer" className="text-xs text-muted hover:text-accent whitespace-nowrap shrink-0">
                  [ View Credential ↗ ]
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
