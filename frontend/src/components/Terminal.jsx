import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { countVisit } from '../api';
import { formatPeriod, getCurrentEducations, getStudyName } from '../utils/experience';
import { formatDate, groupSkills, hasValidUrl, resolveMediaUrl } from '../utils/site';

const QUICK_COMMANDS = ['help', 'about', 'skills', 'projects', 'contact'];
const linkClass = 'text-accent hover:underline';

const External = ({ href, onClick, children }) => (
  <a href={href} onClick={onClick} target="_blank" rel="noreferrer" className={linkClass}>
    {children}
  </a>
);

export default function Terminal({ data }) {
  const { settings, skills, projects, timeline, experiences, educations, certifications, achievements } = data;
  const [entries, setEntries] = useState([]);
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState(null);
  const outputRef = useRef(null);
  const inputRef = useRef(null);
  const nextId = useRef(1);
  const navigate = useNavigate();

  const username = settings.owner_name?.toLowerCase().replace(/\s/g, '') || 'visitor';
  const history = entries.map((entry) => entry.text);

  // Scrolls only the terminal itself, never the page
  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [entries]);

  const list = (items, empty, render) =>
    items.length === 0 ? empty : <ul>{items.map((item, i) => <li key={item.id ?? i}>{render(item, i)}</li>)}</ul>;

  const commands = {
    help: {
      info: 'show this list',
      run: () => (
        <ul>
          {Object.entries(commands).map(([name, command]) => (
            <li key={name} className="flex gap-3">
              <span className="text-accent w-28 shrink-0">{command.usage || name}</span>
              <span>{command.info}</span>
            </li>
          ))}
        </ul>
      )
    },
    about: {
      info: 'who I am',
      run: () => (
        <>
          <p className="text-text">
            {[settings.owner_name, settings.role_title].filter(Boolean).join(' — ')}
          </p>
          <p>{settings.bio || settings.hero_subline}</p>
          {getCurrentEducations(educations).map((item) => (
            <p key={item.id}>Currently following: {[getStudyName(item), item.school].filter(Boolean).join(', ')}</p>
          ))}
          <p>{settings.location}</p>
        </>
      )
    },
    experience: {
      info: 'where I worked',
      run: () => {
        const positions = experiences.flatMap(({ company, positions }) => positions.map((p) => ({ ...p, company })));
        return list(positions, 'No work experience added yet.', (p) => (
          <>
            <span className="text-green">{formatPeriod(p.start, p.end)}</span> {p.title}, {p.company}
          </>
        ));
      }
    },
    education: {
      info: 'where I studied',
      run: () =>
        list(educations, 'No education added yet.', (item) => (
          <>
            <span className="text-green">{formatPeriod(item.start_month, item.end_month)}</span>{' '}
            {[item.degree || item.field_of_study, item.school].filter(Boolean).join(', ')}
          </>
        ))
    },
    skills: {
      info: 'what I work with',
      run: () => {
        const groups = Object.entries(groupSkills(skills));
        return list(groups, 'No skills added yet.', ([category, items]) => (
          <>
            <span className="text-green">{category}:</span> {items.map((s) => s.name).join(', ')}
          </>
        ));
      }
    },
    projects: {
      info: 'list my projects',
      run: () => (
        <>
          {list(projects, 'No projects added yet.', (p, i) => (
            <>
              <span className="text-green">{i + 1}.</span>{' '}
              <Link to={`/projects/${p.slug}`} className={linkClass}>
                {p.title}
              </Link>
            </>
          ))}
          {projects.length > 0 && <p>Type "open 1" to see the details.</p>}
        </>
      )
    },
    open: {
      usage: 'open <number>',
      info: 'open a project',
      run: (arg) => {
        const project = projects[Number(arg) - 1] || projects.find((p) => p.slug === arg);
        if (!project) return 'Project not found. Type "projects" to see the numbers.';
        navigate(`/projects/${project.slug}`);
        return `Opening ${project.title}...`;
      }
    },
    timeline: {
      info: 'my latest updates',
      run: () =>
        list(timeline.slice(0, 5), 'No updates yet.', (post) => (
          <>
            <span className="text-green">{formatDate(post.event_date)}</span> {post.title}
          </>
        ))
    },
    certs: {
      info: 'certifications',
      run: () =>
        list(certifications, 'No certifications added yet.', (cert) => (
          <>
            {cert.title} <span className="text-green">({cert.issuer})</span>
          </>
        ))
    },
    achievements: {
      info: 'awards and milestones',
      run: () => list(achievements, 'No achievements added yet.', (item) => item.title)
    },
    cv: {
      info: 'get my CV',
      run: () =>
        hasValidUrl(settings.cv_url) ? (
          <External href={resolveMediaUrl(settings.cv_url)} onClick={() => countVisit('cv_download')}>
            Open my CV ↗
          </External>
        ) : (
          'My CV is not online yet. Type "contact" to ask me for it.'
        )
    },
    contact: {
      info: 'how to reach me',
      run: () => (
        <ul>
          {settings.email && (
            <li>
              <span className="text-green">email:</span>{' '}
              <a href={`mailto:${settings.email}`} className={linkClass}>
                {settings.email}
              </a>
            </li>
          )}
          {hasValidUrl(settings.linkedin_url) && (
            <li>
              <span className="text-green">linkedin:</span> <External href={settings.linkedin_url}>profile ↗</External>
            </li>
          )}
          {hasValidUrl(settings.github_url) && (
            <li>
              <span className="text-green">github:</span> <External href={settings.github_url}>repos ↗</External>
            </li>
          )}
          <li>Or send me a message with the form at the bottom of this page.</li>
        </ul>
      )
    },
    clear: { info: 'clear the screen' }
  };

  const run = (raw) => {
    const text = raw.trim().slice(0, 100);
    setInput('');
    setHistoryIndex(null);
    if (!text) return;

    const [name, ...args] = text.toLowerCase().split(/\s+/);
    if (name === 'clear') {
      setEntries([]);
      return;
    }
    const output = Object.hasOwn(commands, name)
      ? commands[name].run(args.join(' '))
      : `command not found: ${name}. Type "help" to see what works.`;
    setEntries((prev) => [...prev.slice(-29), { id: nextId.current++, text, output }]);
  };

  // Up and Down go through earlier commands, as in a real terminal
  const handleKeyDown = (e) => {
    if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || history.length === 0) return;
    e.preventDefault();
    const next = (historyIndex ?? history.length) + (e.key === 'ArrowUp' ? -1 : 1);
    if (next >= history.length) {
      setHistoryIndex(null);
      setInput('');
      return;
    }
    const index = Math.max(0, next);
    setHistoryIndex(index);
    setInput(history[index]);
  };

  const prompt = (
    <span className="shrink-0">
      <span className="text-green">visitor@{username}</span>:<span className="text-accent">~</span>$
    </span>
  );

  return (
    <section aria-label="Interactive terminal" className="bg-surface border border-border focus-within:border-accent/60 rounded-lg overflow-hidden transition-colors">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-[#0F1A2E]/80">
        <div className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
        <div className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
        <div className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
        <div className="text-[11px] text-muted ml-2 truncate">try me — type a command</div>
      </div>

      <div
        ref={outputRef}
        className="h-56 overflow-y-auto p-4 sm:p-5 text-[12px] sm:text-[13px] text-muted leading-relaxed"
        onClick={(e) => {
          // Clicking empty space focuses the input, but selecting text or using a link does not
          if (!e.target.closest('a') && !window.getSelection()?.toString()) inputRef.current?.focus();
        }}
      >
        <div role="log" className="space-y-3">
          <p>
            Welcome! Type <span className="text-accent">help</span> to see the commands, or pick one below.
          </p>
          {entries.map((entry) => (
            <div key={entry.id} className="break-words">
              <div className="flex flex-wrap gap-x-2">
                {prompt}
                <span className="text-text">{entry.text}</span>
              </div>
              <div className="mt-1">{entry.output}</div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(input);
          }}
          className="flex items-center gap-2 mt-3"
        >
          <label htmlFor="terminal-input" className="hidden sm:block">
            {prompt}
          </label>
          <span className="sm:hidden text-green">$</span>
          <input
            id="terminal-input"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Terminal command"
            placeholder="help"
            maxLength={100}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="flex-1 min-w-0 bg-transparent text-text text-base sm:text-[13px] caret-accent placeholder:text-muted/40 focus:outline-none"
          />
        </form>
      </div>

      <div className="flex flex-wrap gap-2 px-4 sm:px-5 py-3 border-t border-border">
        {QUICK_COMMANDS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => run(name)}
            className="px-3 py-1.5 rounded border border-border bg-bg/40 text-xs text-muted hover:border-accent hover:text-accent transition-colors"
          >
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
