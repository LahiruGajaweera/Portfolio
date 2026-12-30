import { Link } from 'react-router-dom';
import { getProjectTags, groupSkills, isSameTag } from '../utils/site';

export default function Skills({ skills, projects }) {
  if (!skills || skills.length === 0) return null;

  const grouped = groupSkills(skills);
  const countProjects = (name) =>
    projects.filter((p) => getProjectTags(p).some((tag) => isSameTag(tag, name))).length;
  const hasLinks = skills.some((skill) => countProjects(skill.name) > 0);

  return (
    <section id="skills" className="py-12 md:py-16 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-muted text-[12px] mb-2"><span className="text-green">&gt;</span> skills --list</div>
        <div className="flex flex-wrap items-baseline gap-3 mb-8 md:mb-10">
          <span className="text-accent text-xl font-bold">##</span>
          <h2 className="text-2xl sm:text-3xl font-bold">What I work with</h2>
          {hasLinks && <span className="text-xs text-muted sm:ml-auto">click a numbered skill to see its projects</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="bg-card border border-border rounded-lg p-5 hover:border-accent/40 transition-colors">
              <h3 className="text-[11px] text-muted uppercase tracking-wider mb-4">
                <span className="text-green mr-1">$</span> {category}
              </h3>
              <div className="flex flex-wrap gap-2">
                {items.map((skill) => {
                  const count = countProjects(skill.name);
                  const label = (
                    <>
                      <span className="text-muted">[</span>
                      {skill.name}
                      {count > 0 && <span className="text-green ml-1">{count}</span>}
                      <span className="text-muted">]</span>
                    </>
                  );
                  return count > 0 ? (
                    <Link
                      key={skill.id}
                      to={`/projects?tag=${encodeURIComponent(skill.name)}`}
                      aria-label={`${skill.name}: ${count} ${count === 1 ? 'project' : 'projects'}`}
                      className="text-[12px] text-accent hover:underline"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span key={skill.id} className="text-[12px] text-accent">
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}