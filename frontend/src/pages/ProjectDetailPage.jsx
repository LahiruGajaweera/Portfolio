import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProjects, getSettings } from '../api';
import Footer from '../components/Footer';
import BrutalistFooter from '../components/brutalist/BrutalistFooter';
import { applySiteMeta, formatDate, hasValidUrl, resolveMediaUrl } from '../utils/site';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const [settings, setSettings] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([getSettings(), getProjects()])
      .then(([settingsData, projectsData]) => {
        const list = Array.isArray(projectsData) ? projectsData : [];
        setSettings(settingsData);
        setProjects(list);
        const found = list.find((p) => p.slug === slug);
        applySiteMeta(settingsData, found ? found.title : 'Project Not Found');
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, [slug]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#22D3EE] font-mono">
        Loading project...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text font-mono p-6">
        <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-red text-sm font-bold">✗ Failed to load project</div>
          <p className="text-xs text-muted">Could not reach the portfolio API.</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 rounded bg-accent text-bg text-xs font-bold"
            >
              Retry
            </button>
            <Link to="/projects" className="px-4 py-2 rounded border border-border text-xs text-muted hover:text-text">
              All Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const index = projects.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? projects[index] : null;
  const prevProject = index > 0 ? projects[index - 1] : null;
  const nextProject = index >= 0 && index < projects.length - 1 ? projects[index + 1] : null;
  const isBrutalist = settings?.active_theme === 'brutalist';

  if (!project) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${isBrutalist ? 'bg-[#F5F0E6] text-black font-sans' : 'bg-bg text-text font-mono'}`}>
        <div className={isBrutalist ? 'bg-white border-4 border-black p-8 shadow-[8px_8px_0_#000] max-w-md w-full text-center space-y-4' : 'bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4'}>
          <h1 className={isBrutalist ? 'font-display text-3xl uppercase' : 'text-2xl font-bold text-accent'}>
            Project Not Found
          </h1>
          <p className={isBrutalist ? 'text-sm font-medium' : 'text-xs text-muted'}>
            No project matched &quot;{slug}&quot;.
          </p>
          <Link
            to="/projects"
            className={isBrutalist ? 'inline-block bg-[#2563EB] text-white font-mono text-xs font-bold uppercase px-5 py-2.5 border-4 border-black shadow-[4px_4px_0_#000]' : 'inline-block px-5 py-2.5 rounded bg-accent text-bg text-xs font-bold'}
          >
            ← View All Projects
          </Link>
        </div>
      </div>
    );
  }

  const imageUrl = resolveMediaUrl(project.image_url);
  const hasDemo = hasValidUrl(project.demo_url);
  const hasSource = hasValidUrl(project.source_url);

  if (isBrutalist) {
    return (
      <div className="min-h-screen bg-[#F5F0E6] text-black font-sans flex flex-col">
        <nav className="sticky top-0 z-50 bg-[#F5F0E6] border-b-4 border-black">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-3">
            <Link
              to="/projects"
              className="bg-white text-black font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2 border-4 border-black shadow-[4px_4px_0_#000] hover:bg-[#2563EB] hover:text-white transition-colors"
            >
              ← All Projects
            </Link>
            <Link
              to="/"
              className="font-display text-sm sm:text-base bg-black text-[#F5F0E6] px-3 py-1.5 tracking-tight"
            >
              HOME
            </Link>
          </div>
        </nav>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
          <div className="bg-white border-4 border-black shadow-[8px_8px_0_#000] overflow-hidden">
            {imageUrl && (
              <img
                src={imageUrl}
                alt={project.title}
                className="w-full max-h-[460px] object-cover border-b-4 border-black"
              />
            )}

            <div className="p-6 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs font-bold bg-[#F5F0E6] border-2 border-black px-3 py-1">
                  {formatDate(project.created_at)}
                </span>
                {Boolean(project.featured) && (
                  <span className="font-mono text-xs font-bold bg-[#F97316] border-2 border-black px-3 py-1 uppercase">
                    ★ Favourite Project
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl uppercase leading-tight">
                {project.title}
              </h1>

              <p className="text-base sm:text-lg font-medium leading-relaxed whitespace-pre-line">
                {project.description}
              </p>

              {Array.isArray(project.tags) && project.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {project.tags.map((tag) => (
                    <span key={tag} className="font-mono text-xs font-bold bg-black text-white px-3 py-1 uppercase">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {(hasDemo || hasSource) && (
                <div className="flex flex-wrap gap-4 pt-6 border-t-4 border-black">
                  {hasDemo && (
                    <a
                      href={project.demo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-[#2563EB] text-white font-mono text-xs sm:text-sm font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all"
                    >
                      Live Demo ↗
                    </a>
                  )}
                  {hasSource && (
                    <a
                      href={project.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-white text-black font-mono text-xs sm:text-sm font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all"
                    >
                      Source Code ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {(prevProject || nextProject) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {prevProject ? (
                <Link
                  to={`/projects/${prevProject.slug}`}
                  className="bg-white border-4 border-black p-4 shadow-[4px_4px_0_#000] hover:bg-[#FFF8E7]"
                >
                  <span className="block font-mono text-[11px] font-bold uppercase text-black/60">← Previous</span>
                  <span className="font-display text-lg uppercase">{prevProject.title}</span>
                </Link>
              ) : (
                <div />
              )}
              {nextProject && (
                <Link
                  to={`/projects/${nextProject.slug}`}
                  className="bg-white border-4 border-black p-4 shadow-[4px_4px_0_#000] hover:bg-[#FFF8E7] text-right"
                >
                  <span className="block font-mono text-[11px] font-bold uppercase text-black/60">Next →</span>
                  <span className="font-display text-lg uppercase">{nextProject.title}</span>
                </Link>
              )}
            </div>
          )}
        </main>

        <BrutalistFooter settings={settings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-text font-mono selection:bg-accent selection:text-bg flex flex-col">
      <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-sm">
            <Link to="/projects" className="font-semibold text-accent hover:underline flex items-center gap-1.5">
              <span className="text-green">←</span> cd ~/projects
            </Link>
            <Link to="/" className="text-muted hover:text-text text-xs">
              / home
            </Link>
          </div>
          <div className="text-xs text-muted truncate hidden sm:block">
            <span className="text-green">$</span> cat ~/projects/{project.slug}/README.md
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
        <article className="bg-surface border border-border rounded-xl overflow-hidden shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-border bg-[#0F1A2E]/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <span className="text-xs text-muted ml-2 truncate">~/projects/{project.slug} — zsh</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {Boolean(project.featured) && (
                <span className="text-[11px] px-2.5 py-0.5 rounded bg-yellow/15 border border-yellow/40 text-yellow font-bold">
                  ★ favourite
                </span>
              )}
              <time className="text-xs text-accent">{formatDate(project.created_at)}</time>
            </div>
          </div>

          {imageUrl && (
            <img
              src={imageUrl}
              alt={project.title}
              className="w-full max-h-[460px] object-cover border-b border-border"
            />
          )}

          <div className="p-6 sm:p-10 space-y-6">
            <div>
              <div className="text-xs text-muted mb-2">
                <span className="text-green">&gt;</span> project --inspect {project.slug}
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold text-text">{project.title}</h1>
            </div>

            <p className="text-sm sm:text-[15px] text-muted leading-relaxed whitespace-pre-line border-l-2 border-accent/50 pl-4">
              {project.description}
            </p>

            {Array.isArray(project.tags) && project.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {project.tags.map((tag) => (
                  <span key={tag} className="text-xs text-accent bg-bg border border-border px-2.5 py-1 rounded">
                    <span className="text-muted">[</span>
                    {tag}
                    <span className="text-muted">]</span>
                  </span>
                ))}
              </div>
            )}

            {(hasDemo || hasSource) && (
              <div className="flex flex-wrap gap-4 pt-6 border-t border-border">
                {hasDemo && (
                  <a
                    href={project.demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-2.5 rounded bg-accent text-bg font-semibold text-sm hover:bg-[#67E8F9] transition-colors"
                  >
                    <span className="opacity-50 mr-1">$</span> ./live-demo ↗
                  </a>
                )}
                {hasSource && (
                  <a
                    href={project.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-2.5 rounded border border-border text-text font-semibold text-sm hover:border-accent hover:text-accent transition-colors"
                  >
                    <span className="text-green mr-1">$</span> ./source-code ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </article>

        {(prevProject || nextProject) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevProject ? (
              <Link
                to={`/projects/${prevProject.slug}`}
                className="bg-card border border-border rounded-lg p-4 hover:border-accent/50 transition-colors"
              >
                <span className="block text-[11px] text-muted mb-1">← previous project</span>
                <span className="text-sm font-bold text-accent">{prevProject.title}</span>
              </Link>
            ) : (
              <div />
            )}
            {nextProject && (
              <Link
                to={`/projects/${nextProject.slug}`}
                className="bg-card border border-border rounded-lg p-4 hover:border-accent/50 transition-colors text-right"
              >
                <span className="block text-[11px] text-muted mb-1">next project →</span>
                <span className="text-sm font-bold text-accent">{nextProject.title}</span>
              </Link>
            )}
          </div>
        )}
      </main>

      <Footer settings={settings} />
    </div>
  );
}
