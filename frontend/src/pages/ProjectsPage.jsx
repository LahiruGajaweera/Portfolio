import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProjects, getSettings } from '../api';
import Footer from '../components/Footer';
import BrutalistFooter from '../components/brutalist/BrutalistFooter';
import { applySiteMeta, formatDate, hasValidUrl, resolveMediaUrl } from '../utils/site';

export default function ProjectsPage() {
  const [settings, setSettings] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sortOrder, setSortOrder] = useState('newest');
  const [selectedTag, setSelectedTag] = useState('All');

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

  const sortedProjects = useMemo(() => {
    const filtered =
      selectedTag === 'All'
        ? projects
        : projects.filter((p) => Array.isArray(p.tags) && p.tags.includes(selectedTag));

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

  if (settings?.active_theme === 'brutalist') {
    return (
      <div className="min-h-screen bg-[#F5F0E6] text-black font-sans">
        <nav className="sticky top-0 z-50 bg-[#F5F0E6] border-b-4 border-black">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-3">
            <Link
              to="/"
              className="bg-white text-black font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2 border-4 border-black shadow-[4px_4px_0_#000] hover:bg-[#2563EB] hover:text-white transition-colors"
            >
              ← Back Home
            </Link>
            <div className="font-display text-sm sm:text-xl bg-black text-[#F5F0E6] px-3 py-1 tracking-tight truncate">
              ALL PROJECTS ({sortedProjects.length})
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-block bg-[#F97316] text-black font-mono text-xs font-bold px-3 py-1 border-4 border-black shadow-[4px_4px_0_#000] mb-3 uppercase">
                Timeline Archive
              </div>
              <h1 className="font-display text-4xl sm:text-6xl uppercase">ALL PROJECTS.</h1>
            </div>

            <div className="flex border-4 border-black bg-white shadow-[4px_4px_0_#000]">
              <button
                type="button"
                onClick={() => setSortOrder('newest')}
                className={`px-3 py-2 font-mono text-xs font-bold uppercase border-r-4 border-black ${
                  sortOrder === 'newest' ? 'bg-[#2563EB] text-white' : 'hover:bg-[#F5F0E6]'
                }`}
              >
                Newest First
              </button>
              <button
                type="button"
                onClick={() => setSortOrder('oldest')}
                className={`px-3 py-2 font-mono text-xs font-bold uppercase ${
                  sortOrder === 'oldest' ? 'bg-[#2563EB] text-white' : 'hover:bg-[#F5F0E6]'
                }`}
              >
                Oldest First
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`font-mono text-xs font-bold uppercase px-3 py-1.5 border-2 border-black transition-colors ${
                  selectedTag === tag ? 'bg-black text-white' : 'bg-white hover:bg-[#F97316]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="space-y-6">
            {sortedProjects.map((project, index) => (
              <div
                key={project.id}
                className="bg-white border-4 border-black shadow-[6px_6px_0_#000] flex flex-col md:flex-row overflow-hidden"
              >
                {resolveMediaUrl(project.image_url) ? (
                  <Link to={`/projects/${project.slug}`} className="block border-b-4 md:border-b-0 md:border-r-4 border-black shrink-0 overflow-hidden">
                    <img
                      src={resolveMediaUrl(project.image_url)}
                      alt={project.title}
                      className="w-full md:w-64 h-48 md:h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                ) : (
                  <Link
                    to={`/projects/${project.slug}`}
                    className={`w-full md:w-64 h-36 md:h-auto border-b-4 md:border-b-0 md:border-r-4 border-black flex items-center justify-center font-display text-4xl shrink-0 ${
                      index % 2 === 0 ? 'bg-[#2563EB] text-white' : 'bg-[#F97316] text-black'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </Link>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold bg-[#F5F0E6] border-2 border-black px-2 py-0.5">
                        {formatDate(project.created_at)}
                      </span>
                      {Boolean(project.featured) && (
                        <span className="font-mono text-xs font-bold bg-[#F97316] border-2 border-black px-2 py-0.5 uppercase">
                          ★ Favourite
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl uppercase mb-2">
                      <Link to={`/projects/${project.slug}`} className="hover:text-[#2563EB] transition-colors">
                        {project.title}
                      </Link>
                    </h2>
                    <p className="text-sm font-medium mb-4">{project.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t-4 border-black pt-4">
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(project.tags) &&
                        project.tags.map((tag) => (
                          <span key={tag} className="font-mono text-xs font-bold bg-black text-white px-2 py-1 uppercase">
                            {tag}
                          </span>
                        ))}
                    </div>
                    <div className="flex flex-wrap gap-4">
                      {hasValidUrl(project.demo_url) && (
                        <a href={project.demo_url} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]">
                          Live Demo →
                        </a>
                      )}
                      {hasValidUrl(project.source_url) && (
                        <a href={project.source_url} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]">
                          Source →
                        </a>
                      )}
                      <Link to={`/projects/${project.slug}`} className="font-mono text-xs font-bold uppercase text-[#2563EB] hover:underline">
                        Details →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
        <BrutalistFooter settings={settings} />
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
                className="relative bg-surface border border-border rounded-lg overflow-hidden hover:border-accent/50 transition-colors"
              >
                {/* Timeline dot on desktop */}
                <span className="hidden md:block absolute -left-[37px] top-6 w-3 h-3 rounded-full bg-accent border-2 border-bg shadow-[0_0_10px_rgba(34,211,238,0.6)]" />

                {/* Terminal Title Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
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
                <div className="flex flex-col sm:flex-row">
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
