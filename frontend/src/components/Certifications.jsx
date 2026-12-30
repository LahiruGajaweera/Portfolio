import { formatDate, hasValidUrl, resolveMediaUrl, toDateInput } from '../utils/site';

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
          {certifications.map((cert) => {
            const imageUrl = resolveMediaUrl(cert.image_url);
            const isExpired = cert.expiry_date && cert.expiry_date < toDateInput(new Date());
            return (
              <div key={cert.id} className="bg-card border border-border rounded-lg p-5 hover:border-accent/40 transition-colors flex items-start gap-4">
                {imageUrl && (
                  <a href={imageUrl} target="_blank" rel="noreferrer" aria-label={`Open the image of ${cert.title}`} className="shrink-0">
                    <img src={imageUrl} alt="" loading="lazy" className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-lg bg-white border border-border" />
                  </a>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-text mb-1 break-words">{cert.title}</h3>
                  <p className="text-[13px] text-accent mb-2">{cert.issuer}</p>
                  <div className="text-[12px] text-muted space-y-1">
                    {cert.date_earned && <p>Issued: {formatDate(cert.date_earned)}</p>}
                    {cert.expiry_date && (
                      <p>
                        {isExpired ? 'Expired' : 'Expires'}: {formatDate(cert.expiry_date)}
                      </p>
                    )}
                    {cert.credential_id && <p className="break-all">Credential ID: {cert.credential_id}</p>}
                  </div>
                  {cert.skills?.length > 0 && (
                    <p className="flex flex-wrap gap-x-2 gap-y-1 mt-3 text-[12px] text-accent">
                      {cert.skills.map((skill) => (
                        <span key={skill}>[{skill}]</span>
                      ))}
                    </p>
                  )}
                  {hasValidUrl(cert.credential_url) && (
                    <a href={cert.credential_url} target="_blank" rel="noreferrer" className="inline-block mt-3 text-xs text-muted hover:text-accent whitespace-nowrap">
                      [ View Credential ↗ ]
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
