import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProjects, getSettings } from '../api';
import Footer from '../components/Footer';
import { getProjectTags, applySiteMeta, formatDate, hasValidUrl, resolveMediaUrl } from '../utils/site';

const CASE_STUDY_SECTIONS = [
  { key: 'problem', title: 'The problem' },
  { key: 'challenges', title: 'Challenges' },
  { key: 'result', title: 'Result' }
];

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

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-bg text-text font-mono">
        <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <h1 className="text-2xl font-bold text-accent">
            Project Not Found
          </h1>
          <p className="text-xs text-muted">
            No project matched &quot;{slug}&quot;.
          </p>
          <Link
            to="/projects"
            className="inline-block px-5 py-2.5 rounded bg-accent text-bg text-xs font-bold"
          >
            ← View All Projects
          </Link>
        </div>
      </div>
    );
  }

  const imageUrl = resolveMediaUrl(project.image_url);
  const sections = CASE_STUDY_SECTIONS.filter((section) => project[section.key]);
  const screenshots = Array.isArray(project.screenshots) ? project.screenshots : [];
  const hasDemo = hasValidUrl(project.demo_url);
  const hasSource = hasValidUrl(project.source_url);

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

            {project.my_role && (
              <p className="text-sm">
                <span className="text-green">my_role:</span> <span className="text-text">{project.my_role}</span>
              </p>
            )}

            {getProjectTags(project).length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {getProjectTags(project).map((tag) => (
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

            {sections.map((section) => (
              <section key={section.key} className="pt-6 border-t border-border">
                <h2 className="text-lg sm:text-xl font-bold mb-3">
                  <span className="text-accent mr-2">##</span>
                  {section.title}
                </h2>
                <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{project[section.key]}</p>
              </section>
            ))}

            {screenshots.length > 0 && (
              <section className="pt-6 border-t border-border">
                <h2 className="text-lg sm:text-xl font-bold mb-4">
                  <span className="text-accent mr-2">##</span>
                  Screenshots
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {screenshots.map((url, index) => (
                    <a
                      key={url}
                      href={resolveMediaUrl(url)}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg overflow-hidden border border-border hover:border-accent transition-colors"
                    >
                      <img
                        src={resolveMediaUrl(url)}
                        alt={`${project.title} screenshot ${index + 1}`}
                        loading="lazy"
                        className="w-full aspect-video object-cover object-top"
                      />
                    </a>
                  ))}
                </div>
              </section>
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
