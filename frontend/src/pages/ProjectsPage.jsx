import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProjects, getSettings } from '../api';
import Footer from '../components/Footer';
import { applySiteMeta, formatDate, hasValidUrl, isSameTag, resolveMediaUrl } from '../utils/site';

export default function ProjectsPage() {
  const [settings, setSettings] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sortOrder, setSortOrder] = useState('newest');
  const [searchParams, setSearchParams] = useSearchParams();

  const loadData = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([getSettings(), getProjects()])
      .then(([settingsData, projectsData]) => {
        setSettings(settingsData);
        setProjects(Array.isArray(projectsData) ? projectsData : []);
        applySiteMeta(settingsData, 'All Projects');
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadData();
  }, [loadData]);

  const allTags = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => {
      if (Array.isArray(p.tags)) {
        p.tags.forEach((tag) => set.add(tag));
      }
    });
    return ['All', ...Array.from(set)];
  }, [projects]);

  // The filter lives in the address (?tag=React), so skills can link to it and it can be shared
  const tagParam = searchParams.get('tag');
  const selectedTag = (tagParam && allTags.find((tag) => isSameTag(tag, tagParam))) || 'All';
  const setSelectedTag = (tag) => setSearchParams(tag === 'All' ? {} : { tag }, { replace: true });

  const sortedProjects = useMemo(() => {
    const filtered =
      selectedTag === 'All'
        ? projects
        : projects.filter((p) => Array.isArray(p.tags) && p.tags.some((tag) => isSameTag(tag, selectedTag)));

    return [...filtered].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeA !== timeB) {
        return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
      }
      return sortOrder === 'newest' ? b.id - a.id : a.id - b.id;
    });
  }, [projects, selectedTag, sortOrder]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#22D3EE] font-mono">
        Loading projects...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text font-mono p-6">
        <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-red text-sm font-bold">✗ Failed to load projects</div>
          <p className="text-xs text-muted">Unable to connect to the portfolio API.</p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={loadData} className="px-4 py-2 rounded bg-accent text-bg text-xs font-bold">
              $ ./retry
            </button>
            <Link to="/" className="px-4 py-2 rounded border border-border text-xs text-muted hover:text-text">
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-text font-mono selection:bg-accent selection:text-bg flex flex-col">
      <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-4">
          <Link to="/" className="text-sm font-semibold text-accent hover:underline flex items-center gap-2">
            <span className="text-green">←</span> cd ~
          </Link>
          <div className="text-xs sm:text-[13px] text-muted truncate">
            <span className="text-green">$</span> ls -lt ~/projects
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* Header & Sort Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-muted text-[12px] mb-2">
              <span className="text-green">&gt;</span> projects --all --sort={sortOrder}
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-accent text-xl font-bold">##</span>
              <h1 className="text-2xl sm:text-4xl font-bold">All Projects</h1>
              <span className="text-xs text-muted">({sortedProjects.length})</span>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setSortOrder('newest')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                sortOrder === 'newest' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
              }`}
            >
              newest first
            </button>
            <button
              type="button"
              onClick={() => setSortOrder('oldest')}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                sortOrder === 'oldest' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
              }`}
            >
              oldest first
            </button>
          </div>
        </div>

        {/* Tag Filter Bar */}
        <div className="flex flex-wrap gap-2 mb-10 pb-6 border-b border-border">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`px-3 py-1 rounded text-xs border transition-colors ${
                selectedTag === tag
                  ? 'bg-accent/15 border-accent text-accent font-bold'
                  : 'bg-surface border-border text-muted hover:border-accent/50 hover:text-text'
              }`}
            >
              {tag === 'All' ? '--all' : `[${tag}]`}
            </button>
          ))}
        </div>

        {/* Chronological Timeline List */}
        {sortedProjects.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-10 text-center text-muted text-sm">
            No projects matched this filter.
          </div>
        ) : (
          <div className="relative space-y-6 md:pl-8 md:border-l md:border-border">
            {sortedProjects.map((project) => (
              <article
                key={project.id}
                className="relative bg-surface border border-border rounded-lg hover:border-accent/50 transition-colors"
              >
                {/* Timeline dot on desktop */}
                <span className="hidden md:block absolute -left-[39px] top-5 w-3 h-3 rounded-full bg-accent border-2 border-bg shadow-[0_0_10px_rgba(34,211,238,0.6)]" />

                {/* Terminal Title Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border rounded-t-lg bg-[#0F1A2E]/80">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
                    <span className="text-[11px] text-muted ml-2 truncate">
                      ~/projects/{project.slug}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {Boolean(project.featured) && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-yellow/15 border border-yellow/40 text-yellow font-bold">
                        ★ favourite
                      </span>
                    )}
                    <time className="text-[11px] text-accent">
                      {formatDate(project.created_at)}
                    </time>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-col sm:flex-row rounded-b-lg overflow-hidden">
                  {resolveMediaUrl(project.image_url) && (
                    <Link to={`/projects/${project.slug}`} className="block border-b sm:border-b-0 sm:border-r border-border shrink-0 overflow-hidden">
                      <img
                        src={resolveMediaUrl(project.image_url)}
                        alt={project.title}
                        className="w-full sm:w-56 md:w-64 h-48 sm:h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </Link>
                  )}
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <h2 className="text-xl font-bold text-text mb-2">
                        <Link to={`/projects/${project.slug}`} className="hover:text-accent transition-colors">
                          {project.title}
                        </Link>
                      </h2>
                      <p className="text-[13px] text-muted leading-relaxed mb-4">
                        {project.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-border/60">
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(project.tags) &&
                          project.tags.map((tag) => (
                            <span key={tag} className="text-[12px] text-accent">
                              <span className="text-muted">[</span>
                              {tag}
                              <span className="text-muted">]</span>
                            </span>
                          ))}
                      </div>

                      <div className="flex flex-wrap gap-4 text-[12px]">
                        {hasValidUrl(project.demo_url) && (
                          <a
                            href={project.demo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted hover:text-accent transition-colors"
                          >
                            <span className="text-accent">↗</span> live demo
                          </a>
                        )}
                        {hasValidUrl(project.source_url) && (
                          <a
                            href={project.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted hover:text-accent transition-colors"
                          >
                            <span className="text-accent">↗</span> source code
                          </a>
                        )}
                        <Link to={`/projects/${project.slug}`} className="text-accent hover:underline font-semibold">
                          details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer settings={settings} />
    </div>
  );
}
