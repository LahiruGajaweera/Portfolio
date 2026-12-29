import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSettings, getTimeline } from '../api';
import Footer from '../components/Footer';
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
                  className="relative bg-surface border border-border rounded-lg hover:border-accent/50 transition-colors"
                >
                  <span className="hidden md:block absolute -left-[39px] top-5 w-3 h-3 rounded-full bg-accent border-2 border-bg shadow-[0_0_10px_rgba(34,211,238,0.6)]" />

                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border rounded-t-lg bg-[#0F1A2E]/80">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${meta.terminalClass}`}>
                      {meta.terminalTag}
                    </span>
                    <time className="text-[11px] text-accent">
                      {formatDate(post.event_date)}
                    </time>
                  </div>

                  <div className="flex flex-col sm:flex-row rounded-b-lg overflow-hidden">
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
