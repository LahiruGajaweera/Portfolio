import { useEffect, useState } from 'react';
import { getAllSkills } from '../../api';
import { SKILL_CATEGORIES, isSameTag, splitTags } from '../../utils/site';
import { inputClass, labelClass } from './formStyles';

/**
 * A comma separated list of skills, with the skills of the portfolio as buttons to add.
 * Asks for the category of a skill that is not in the portfolio yet: categories is { Docker: 'Tools' }.
 */
export default function SkillsField({ id, value, onChange, categories, onCategoriesChange, label = 'Skills', hint }) {
  const [allSkills, setAllSkills] = useState(null); // null until loaded

  // Without them the field still works, and new skills get the category "Other"
  useEffect(() => {
    getAllSkills()
      .then((data) => setAllSkills(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const chosen = splitTags(value);
  const known = (allSkills || []).map((skill) => skill.name);
  const suggested = known.filter((name) => !chosen.some((tag) => isSameTag(tag, name)));
  const added = chosen.filter(
    (tag, i) =>
      allSkills && !known.some((name) => isSameTag(name, tag)) && chosen.findIndex((other) => isSameTag(other, tag)) === i
  );
  const categoryNames = Array.from(new Set([...SKILL_CATEGORIES, ...(allSkills || []).map((skill) => skill.category)]));

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label} (comma separated)
      </label>
      <input
        id={id}
        placeholder="React, Node.js, MySQL"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      {hint && <p className="text-[11px] text-muted mt-1">{hint}</p>}

      {added.length > 0 && (
        <div className="mt-2 rounded-lg border border-accent/40 bg-accent/5 p-3 space-y-2">
          <p className="text-[11px] text-muted">New skills. Choose where each one belongs:</p>
          {added.map((name, i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <span className="text-xs text-text font-semibold min-w-0 break-words">{name}</span>
              <select
                required
                aria-label={`Category of ${name}`}
                value={categories[name] || ''}
                onChange={(e) => onCategoriesChange({ ...categories, [name]: e.target.value })}
                className="w-44 shrink-0 bg-surface border border-border rounded-lg p-2 text-xs text-text focus:outline-none focus:border-accent"
              >
                <option value="">Choose category</option>
                {categoryNames.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {suggested.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {suggested.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onChange([...chosen, name].join(', '))}
              className="px-2.5 py-1 rounded border border-border text-[11px] text-muted hover:border-accent hover:text-accent transition-colors"
            >
              + {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
