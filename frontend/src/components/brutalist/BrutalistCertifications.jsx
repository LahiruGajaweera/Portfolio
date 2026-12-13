export default function BrutalistCertifications({ certifications }) {
  if (!certifications || certifications.length === 0) return null;

  return (
    <section id="certifications" className="py-14 md:py-20 bg-[#F5F0E6] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
          03 / Certifications
        </div>
        <h2 className="font-display text-4xl sm:text-5xl uppercase mb-8 md:mb-10">THE CREDENTIALS.</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certifications.map((cert) => (
            <div
              key={cert.id}
              className="bg-white border-4 border-black p-6 shadow-[6px_6px_0_#000] flex flex-col sm:flex-row justify-between items-start gap-4 hover:-translate-y-1 transition-transform"
            >
              <div className="min-w-0">
                <span className="inline-block bg-[#F97316] text-black font-mono text-[11px] font-bold uppercase px-2 py-0.5 border-2 border-black mb-3">
                  {cert.issuer}
                </span>
                <h3 className="font-display text-xl sm:text-2xl uppercase leading-tight mb-2">
                  {cert.title}
                </h3>
                <p className="font-mono text-xs font-bold text-black/70">
                  Issued: {cert.date_earned ? new Date(cert.date_earned).toLocaleDateString() : 'N/A'}
                </p>
              </div>

              {cert.credential_url && (
                <a
                  href={cert.credential_url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#2563EB] text-white font-mono text-xs font-bold uppercase px-3 py-2 border-2 border-black shadow-[3px_3px_0_#000] hover:translate-y-0.5 hover:shadow-none transition-all whitespace-nowrap shrink-0"
                >
                  Verify →
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
