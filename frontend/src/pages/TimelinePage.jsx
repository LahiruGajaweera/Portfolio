import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSettings, getTimeline } from '../api';
import Footer from '../components/Footer';
import BrutalistFooter from '../components/brutalist/BrutalistFooter';
import { applySiteMeta, formatDate, hasValidUrl, resolveMediaUrl } from '../utils/site';
import { TIMELINE_CATEGORY_LIST, getTimelineCategoryMeta } from '../utils/timeline';

export default function TimelinePage() {
  const [settings, setSettings] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [search, setSearch] = useState('');

  const loadData = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([getSettings(), getTimeline()])
      .then(([settingsData, timelineData]) => {
        setSettings(settingsData);
        setPosts(Array.isArray(timelineData) ? timelineData : []);
        applySiteMeta(settingsData, 'Dev Timeline');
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

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = posts.filter((post) => {
      if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;
      if (!q) return true;
      const tagMatch = Array.isArray(post.tags)
        ? post.tags.some((t) => String(t).toLowerCase().includes(q))
        : false;
      return (
        post.title?.toLowerCase().includes(q) ||
        post.content?.toLowerCase().includes(q) ||
        tagMatch
      );
    });

    return [...list].sort((a, b) => {
      const timeA = a.event_date ? new Date(a.event_date).getTime() : 0;
      const timeB = b.event_date ? new Date(b.event_date).getTime() : 0;
      if (timeA !== timeB) {
        return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
      }
      return sortOrder === 'newest' ? b.id - a.id : a.id - b.id;
    });
  }, [posts, categoryFilter, search, sortOrder]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#22D3EE] font-mono">
        Loading timeline...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text font-mono p-6">
        <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-red text-sm font-bold">✗ Failed to load timeline</div>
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
      <div className="min-h-screen bg-[#F5F0E6] text-black font-sans flex flex-col">
        <nav className="sticky top-0 z-50 bg-[#F5F0E6] border-b-4 border-black">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center gap-3">
            <Link
              to="/"
              className="bg-white text-black font-mono text-xs sm:text-sm font-bold uppercase px-4 py-2 border-4 border-black shadow-[4px_4px_0_#000] hover:bg-[#2563EB] hover:text-white transition-colors"
            >
              ← Back Home
            </Link>
            <div className="font-display text-sm sm:text-xl bg-black text-[#F5F0E6] px-3 py-1 tracking-tight truncate">
              TIMELINE ({filteredPosts.length})
            </div>
          </div>
        </nav>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-block bg-[#F97316] text-black font-mono text-xs font-bold px-3 py-1 border-4 border-black shadow-[4px_4px_0_#000] mb-3 uppercase">
                Developer Log
              </div>
              <h1 className="font-display text-4xl sm:text-6xl uppercase">MY JOURNEY.</h1>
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

          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`font-mono text-xs font-bold uppercase px-3 py-1.5 border-2 border-black transition-colors ${
                  categoryFilter === 'all' ? 'bg-black text-white' : 'bg-white hover:bg-[#F97316]'
                }`}
              >
                All ({posts.length})
              </button>
              {TIMELINE_CATEGORY_LIST.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  className={`font-mono text-xs font-bold uppercase px-3 py-1.5 border-2 border-black transition-colors ${
                    categoryFilter === cat.value ? 'bg-black text-white' : 'bg-white hover:bg-[#F97316]'
                  }`}
                >
                  {cat.brutalistTag}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search updates..."
              className="w-full sm:w-64 bg-white border-4 border-black px-3 py-2 font-mono text-xs font-bold focus:outline-none"
            />
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-white border-4 border-black p-10 text-center font-mono text-sm font-bold shadow-[6px_6px_0_#000]">
              No timeline posts found.
            </div>
          ) : (
            <div className="space-y-6">
              {filteredPosts.map((post) => {
                const meta = getTimelineCategoryMeta(post.category);
                const imageUrl = resolveMediaUrl(post.image_url);
                return (
                  <article
                    key={post.id}
                    className="bg-white border-4 border-black shadow-[6px_6px_0_#000] flex flex-col md:flex-row overflow-hidden"
                  >
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={post.title}
                        className="w-full md:w-72 h-52 md:h-auto object-cover border-b-4 md:border-b-0 md:border-r-4 border-black shrink-0"
                      />
                    )}

                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className={`font-mono text-xs font-bold uppercase px-2.5 py-0.5 border-2 border-black ${meta.brutalistClass}`}>
                            {meta.brutalistTag}
                          </span>
                          <time className="font-mono text-xs font-bold bg-[#F5F0E6] border-2 border-black px-2 py-0.5">
                            {formatDate(post.event_date)}
                          </time>
                        </div>

                        <h2 className="font-display text-2xl sm:text-3xl uppercase mb-2">
                          {post.title}
                        </h2>
                        <p className="text-sm sm:text-base font-medium whitespace-pre-line leading-relaxed">
                          {post.content}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t-4 border-black pt-4">
                        <div className="flex flex-wrap gap-2">
                          {Array.isArray(post.tags) &&
                            post.tags.map((tag) => (
                              <span key={tag} className="font-mono text-xs font-bold bg-black text-white px-2 py-1 uppercase">
                                {tag}
                              </span>
                            ))}
                        </div>
                        {hasValidUrl(post.link_url) && (
                          <a
                            href={post.link_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-xs font-bold uppercase hover:text-[#2563EB]"
                          >
                            View Link →
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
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
          <Link to="/" className="text-sm font-semibold text-accent hover:underline flex items-center gap-2">
            <span className="text-green">←</span> cd ~
          </Link>
          <div className="text-xs sm:text-[13px] text-muted truncate">
            <span className="text-green">$</span> git log --journey --all
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-muted text-[12px] mb-2">
              <span className="text-green">&gt;</span> timeline --sort={sortOrder}
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-accent text-xl font-bold">##</span>
              <h1 className="text-2xl sm:text-4xl font-bold">Dev Timeline</h1>
              <span className="text-xs text-muted">({filteredPosts.length})</span>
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

        {/* Category Filter + Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-6 border-b border-border">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1 rounded text-xs border transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-accent/15 border-accent text-accent font-bold'
                  : 'bg-surface border-border text-muted hover:border-accent/50 hover:text-text'
              }`}
            >
              --all ({posts.length})
            </button>
            {TIMELINE_CATEGORY_LIST.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`px-3 py-1 rounded text-xs border transition-colors ${
                  categoryFilter === cat.value
                    ? 'bg-accent/15 border-accent text-accent font-bold'
                    : 'bg-surface border-border text-muted hover:border-accent/50 hover:text-text'
                }`}
              >
                {cat.terminalTag}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search timeline..."
            className="w-full sm:w-64 bg-surface border border-border rounded-lg px-3.5 py-2 text-xs text-text placeholder:text-muted/60 focus:outline-none focus:border-accent"
          />
        </div>

        {filteredPosts.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-10 text-center text-muted text-sm">
            No timeline posts matched your filter.
          </div>
        ) : (
          <div className="relative space-y-6 md:pl-8 md:border-l md:border-border">
            {filteredPosts.map((post) => {
              const meta = getTimelineCategoryMeta(post.category);
              const imageUrl = resolveMediaUrl(post.image_url);
              return (
                <article
                  key={post.id}
                  className="relative bg-surface border border-border rounded-lg overflow-hidden hover:border-accent/50 transition-colors"
                >
                  <span className="hidden md:block absolute -left-[37px] top-6 w-3 h-3 rounded-full bg-accent border-2 border-bg shadow-[0_0_10px_rgba(34,211,238,0.6)]" />

                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${meta.terminalClass}`}>
                      {meta.terminalTag}
                    </span>
                    <time className="text-[11px] text-accent">
                      {formatDate(post.event_date)}
                    </time>
                  </div>

                  <div className="flex flex-col sm:flex-row">
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={post.title}
                        className="w-full sm:w-56 md:w-64 h-48 sm:h-auto object-cover border-b sm:border-b-0 sm:border-r border-border shrink-0"
                      />
                    )}
                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <h2 className="text-xl font-bold text-text mb-2">{post.title}</h2>
                        <p className="text-[13px] text-muted leading-relaxed whitespace-pre-line mb-4">
                          {post.content}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-border/60">
                        <div className="flex flex-wrap gap-2">
                          {Array.isArray(post.tags) &&
                            post.tags.map((tag) => (
                              <span key={tag} className="text-[12px] text-accent">
                                <span className="text-muted">[</span>
                                {tag}
                                <span className="text-muted">]</span>
                              </span>
                            ))}
                        </div>
                        {hasValidUrl(post.link_url) && (
                          <a
                            href={post.link_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[12px] text-green hover:underline"
                          >
                            [ View Link ↗ ]
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer settings={settings} />
    </div>
  );
}
