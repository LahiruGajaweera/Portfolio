import { Link } from 'react-router-dom';
import { hasValidUrl, resolveMediaUrl } from '../../utils/site';

export default function BrutalistProjects({ projects }) {
  if (!projects || projects.length === 0) return null;

  const favouriteProjects = projects.filter((p) => Boolean(p.featured)).slice(0, 3);
  const displayedProjects = favouriteProjects.length > 0 ? favouriteProjects : projects.slice(0, 3);

  return (
    <section id="projects" className="py-14 md:py-20 bg-[#FFF8E7] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
          02 / Projects
        </div>
        <h2 className="font-display text-4xl sm:text-5xl uppercase mb-8 md:mb-10">THE WORK.</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {displayedProjects.map((project, i) => {
            const imageUrl = resolveMediaUrl(project.image_url);
            const hasDemo = hasValidUrl(project.demo_url);
            const hasSource = hasValidUrl(project.source_url);

            return (
              <div key={project.id} className="bg-white border-4 border-black shadow-[8px_8px_0_#000] flex flex-col hover:-translate-y-1 transition-transform">
                <Link to={`/projects/${project.slug}`} className="block border-b-4 border-black overflow-hidden">
                  {imageUrl ? (
                    <img 
                      src={imageUrl} 
                      alt={project.title} 
                      className="h-40 w-full object-cover hover:scale-105 transition-transform duration-300" 
                    />
                  ) : (
                    <div className={`h-40 flex items-center justify-center font-display text-4xl uppercase ${i % 2 === 0 ? 'bg-[#2563EB] text-white' : 'bg-[#F97316] text-black'}`}>
                      0{i + 1}
                    </div>
                  )}
                </Link>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-display text-2xl uppercase leading-tight mb-2">
                    <Link to={`/projects/${project.slug}`} className="hover:text-[#2563EB] transition-colors">
                      {project.title}
                    </Link>
                  </h3>
                  <p className="text-sm font-medium mb-4 flex-1 line-clamp-3">{project.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {project.tags.map(tag => (
                      <span key={tag} className="font-mono text-xs font-bold bg-black text-white px-2 py-1 uppercase">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t-4 border-black pt-4">
                    <div className="flex flex-wrap gap-4">
                      {hasDemo && (
                        <a href={project.demo_url} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]">
                          Live Demo →
                        </a>
                      )}
                      {hasSource && (
                        <a href={project.source_url} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]">
                          Source →
                        </a>
                      )}
                    </div>
                    <Link to={`/projects/${project.slug}`} className="font-mono text-xs font-bold uppercase text-[#2563EB] hover:underline">
                      Details →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex justify-end">
          <Link
            to="/projects"
            className="bg-[#2563EB] text-white font-mono font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all"
          >
            See More →
          </Link>
        </div>
      </div>
    </section>
  );
}
