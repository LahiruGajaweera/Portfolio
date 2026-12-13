import { Link } from 'react-router-dom';
import { formatDate, hasValidUrl, resolveMediaUrl } from '../../utils/site';
import { getTimelineCategoryMeta } from '../../utils/timeline';

export default function BrutalistTimeline({ posts }) {
  if (!posts || posts.length === 0) return null;

  const displayed = posts.slice(0, 4);

  return (
    <section id="timeline" className="py-14 md:py-20 bg-[#F5F0E6] border-t-4 border-black font-sans text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 md:mb-10">
          <div>
            <div className="inline-block bg-black text-[#F5F0E6] font-mono text-xs font-bold px-3 py-1 mb-4 uppercase tracking-widest">
              03 / Dev Timeline
            </div>
            <h2 className="font-display text-4xl sm:text-5xl uppercase">THE JOURNEY.</h2>
          </div>
          <span className="font-mono text-xs font-bold bg-white border-2 border-black px-3 py-1">
            LATEST {displayed.length} OF {posts.length}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {displayed.map((post) => {
            const meta = getTimelineCategoryMeta(post.category);
            const imageUrl = resolveMediaUrl(post.image_url);

            return (
              <article
                key={post.id}
                className="bg-white border-4 border-black shadow-[6px_6px_0_#000] flex flex-col overflow-hidden"
              >
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt={post.title}
                    className="h-44 w-full object-cover border-b-4 border-black"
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

                    <h3 className="font-display text-xl sm:text-2xl uppercase leading-tight mb-2">
                      {post.title}
                    </h3>
                    <p className="text-sm font-medium leading-relaxed line-clamp-3">
                      {post.content}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-4 border-black">
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(post.tags) &&
                        post.tags.map((tag) => (
                          <span key={tag} className="font-mono text-[11px] font-bold bg-black text-white px-2 py-0.5 uppercase">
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

        <div className="mt-10 flex justify-end">
          <Link
            to="/timeline"
            className="bg-[#F97316] text-black font-mono font-bold uppercase px-6 py-3 border-4 border-black shadow-[4px_4px_0_#000] hover:translate-y-1 hover:shadow-none transition-all"
          >
            View Full Timeline →
          </Link>
        </div>
      </div>
    </section>
  );
}
