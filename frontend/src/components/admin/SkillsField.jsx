import { useEffect, useState } from 'react';
import { getSkills } from '../../api';
import { isSameTag, splitTags } from '../../utils/site';
import { inputClass, labelClass } from './formStyles';

/**
 * A comma separated list of skills, with the skills of the portfolio as buttons to add.
 */
export default function SkillsField({ id, value, onChange }) {
  const [allSkills, setAllSkills] = useState([]);

  // Only suggestions, so the field works without them
  useEffect(() => {
    getSkills()
      .then((data) => setAllSkills(Array.isArray(data) ? data.map((skill) => skill.name) : []))
      .catch(() => {});
  }, []);

  const chosen = splitTags(value);
  const suggested = allSkills.filter((name) => !chosen.some((tag) => isSameTag(tag, name)));

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Skills (comma separated)
      </label>
      <input
        id={id}
        placeholder="React, Node.js, Teamwork"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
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
