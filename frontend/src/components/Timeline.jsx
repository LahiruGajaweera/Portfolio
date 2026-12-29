import { Link } from 'react-router-dom';
import { formatDate, hasValidUrl, resolveMediaUrl } from '../utils/site';
import { getTimelineCategoryMeta } from '../utils/timeline';

export default function Timeline({ posts }) {
  if (!posts || posts.length === 0) return null;

  const displayed = posts.slice(0, 4);

  return (
    <section id="timeline" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2">
          <span className="text-green">&gt;</span> git log --journey --limit=4
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8 md:mb-10">
          <div className="flex items-baseline gap-3">
            <span className="text-accent text-xl font-bold">##</span>
            <h2 className="text-2xl sm:text-3xl font-bold">Dev Timeline</h2>
          </div>
          {posts.length > displayed.length && (
            <span className="text-xs text-muted">
              showing {displayed.length} of {posts.length} updates
            </span>
          )}
        </div>

        <div className="relative space-y-5 md:pl-8 md:border-l md:border-border">
          {displayed.map((post) => {
            const meta = getTimelineCategoryMeta(post.category);
            const imageUrl = resolveMediaUrl(post.image_url);

            return (
              <article
                key={post.id}
                className="relative bg-card border border-border rounded-lg hover:border-accent/50 transition-colors"
              >
                {/* Timeline dot */}
                <span className="hidden md:block absolute -left-[39px] top-5 w-3 h-3 rounded-full bg-accent border-2 border-bg shadow-[0_0_10px_rgba(34,211,238,0.6)]" />

                <div className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start">
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt={post.title}
                      className="w-full sm:w-44 h-40 sm:h-28 object-cover rounded-lg border border-border shrink-0"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${meta.terminalClass}`}>
                        {meta.terminalTag}
                      </span>
                      <time className="text-[12px] text-accent">
                        {formatDate(post.event_date)}
                      </time>
                    </div>

                    <h3 className="text-lg font-bold text-text mb-1.5">{post.title}</h3>
                    <p className="text-[13px] text-muted leading-relaxed mb-3 line-clamp-3">
                      {post.content}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(post.tags) &&
                          post.tags.map((tag) => (
                            <span key={tag} className="text-[11px] text-accent">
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
                          className="text-[12px] text-green hover:underline whitespace-nowrap"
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

        <div className="mt-8 flex justify-end">
          <Link
            to="/timeline"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded border border-border bg-surface text-sm font-semibold text-accent hover:border-accent hover:bg-accent hover:text-bg transition-colors"
          >
            <span className="text-green">$</span> view full timeline →
          </Link>
        </div>
      </div>
    </section>
  );
}
