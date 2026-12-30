import { Link } from 'react-router-dom';
import { getProjectTags, hasValidUrl, resolveMediaUrl } from '../utils/site';

export default function Projects({ projects }) {
  if (!projects || projects.length === 0) return null;

  const favouriteProjects = projects.filter((p) => Boolean(p.featured)).slice(0, 3);
  const displayedProjects = favouriteProjects.length > 0 ? favouriteProjects : projects.slice(0, 3);

  return (
    <section id="projects" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> projects --featured</div>
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8 md:mb-10">
          <div className="flex items-baseline gap-3">
            <span className="text-accent text-xl font-bold">##</span>
            <h2 className="text-2xl sm:text-3xl font-bold">Selected Work</h2>
          </div>
          {projects.length > displayedProjects.length && (
            <span className="text-xs text-muted">
              showing {displayedProjects.length} of {projects.length}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedProjects.map((project) => {
            const imageUrl = resolveMediaUrl(project.image_url);
            const hasDemo = hasValidUrl(project.demo_url);
            const hasSource = hasValidUrl(project.source_url);

            return (
              <div key={project.id} className="bg-surface border border-border rounded-lg overflow-hidden hover:-translate-y-1 hover:border-accent/50 transition-all min-w-0 flex flex-col">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
                  <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
                  <div className="text-[11px] text-muted ml-2 truncate">{project.slug} — zsh</div>
                </div>

                {imageUrl && (
                  <Link to={`/projects/${project.slug}`} className="block overflow-hidden border-b border-border">
                    <img
                      src={imageUrl}
                      alt={project.title}
                      className="h-40 w-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-[11px] text-muted mb-2 truncate">
                    <span className="text-green">~/projects/</span>{project.slug}
                  </div>
                  <h3 className="text-lg font-bold mb-2">
                    <Link to={`/projects/${project.slug}`} className="hover:text-accent transition-colors">
                      {project.title}
                    </Link>
                  </h3>
                  <p className="text-[13px] text-muted mb-4 line-clamp-3 flex-1">{project.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-5">
                    {getProjectTags(project).map(tag => (
                      <span key={tag} className="text-[12px] text-accent">
                        <span className="text-muted">[</span>{tag}<span className="text-muted">]</span>
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
                    <div className="flex flex-wrap gap-4">
                      {hasDemo && (
                        <a href={project.demo_url} target="_blank" rel="noreferrer" className="text-muted hover:text-accent transition-colors">
                          <span className="text-accent">↗</span> live demo
                        </a>
                      )}
                      {hasSource && (
                        <a href={project.source_url} target="_blank" rel="noreferrer" className="text-muted hover:text-accent transition-colors">
                          <span className="text-accent">↗</span> source code
                        </a>
                      )}
                    </div>
                    <Link to={`/projects/${project.slug}`} className="text-accent hover:underline font-semibold">
                      details →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded border border-border bg-surface text-sm font-semibold text-accent hover:border-accent hover:bg-accent hover:text-bg transition-colors"
          >
            <span className="text-green">$</span> view all projects →
          </Link>
        </div>
      </div>
    </section>
  );
}
