import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  adminFetch,
  getSettings,
  getProjects,
  getSkills,
  getCertifications,
  getAchievements,
  getEducations,
  getTimeline,
  getMessages,
  getStats
} from '../../api';
import { useConfirm } from '../../components/admin/ConfirmDialog';
import StatusBanner from '../../components/admin/StatusBanner';
import { getCurrentEducations, getStudyName } from '../../utils/experience';
import { API_URL, formatDate, hasValidUrl, resolveMediaUrl } from '../../utils/site';
import { getTimelineCategoryMeta } from '../../utils/timeline';

export default function DashboardHome() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [stats, setStats] = useState({
    projects: 0,
    skills: 0,
    certifications: 0,
    achievements: 0,
    timeline: 0,
    unreadMessages: 0
  });
  const [visitors, setVisitors] = useState(null);
  const [educations, setEducations] = useState([]);
  const [projects, setProjects] = useState([]);
  const [recentTimeline, setRecentTimeline] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const loadData = async () => {
    try {
      const [settingsData, projectsData, skillsData, certsData, achievementsData, timelineData, messagesData, visitorData, educationsData] =
        await Promise.all([
          getSettings(),
          getProjects(),
          getSkills(),
          getCertifications(),
          getAchievements(),
          getTimeline().catch(() => []),
          getMessages().catch(() => []),
          getStats().catch(() => null),
          getEducations().catch(() => [])
        ]);

      setSettings(settingsData);
      setVisitors(visitorData);
      setEducations(Array.isArray(educationsData) ? educationsData : []);
      setStats({
        projects: Array.isArray(projectsData) ? projectsData.length : 0,
        skills: Array.isArray(skillsData) ? skillsData.length : 0,
        certifications: Array.isArray(certsData) ? certsData.length : 0,
        achievements: Array.isArray(achievementsData) ? achievementsData.length : 0,
        timeline: Array.isArray(timelineData) ? timelineData.length : 0,
        unreadMessages: Array.isArray(messagesData)
          ? messagesData.filter((m) => !Boolean(m.is_read)).length
          : 0
      });
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      setRecentTimeline(Array.isArray(timelineData) ? timelineData.slice(0, 4) : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setStatus({ type: '', text: '' });
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await adminFetch(`${API_URL}/api/settings/avatar`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        await loadData();
        setStatus({ type: 'success', text: 'Profile avatar updated!' });
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus({ type: 'error', text: data.error || 'Failed to upload image.' });
      }
    } catch (err) {
      console.error(err);
      setStatus({ type: 'error', text: 'Network error while uploading image.' });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const ok = await confirm({
      title: 'Remove your profile photo?',
      text: 'Your initials will be shown on the site instead.',
      action: 'Remove'
    });
    if (!ok) return;
    setStatus({ type: '', text: '' });
    try {
      const res = await adminFetch(`${API_URL}/api/settings/avatar`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await loadData();
        setStatus({ type: 'success', text: 'Profile avatar removed.' });
      } else {
        setStatus({ type: 'error', text: 'Failed to remove avatar.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error while removing avatar.' });
    }
  };

  if (!settings) {
    return (
      <div className="w-full animate-pulse space-y-6">
        <div className="h-8 w-56 bg-card rounded" />
        <div className="h-80 bg-card border border-border rounded-2xl" />
      </div>
    );
  }

  const initials = (settings.owner_name || 'L')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const statCards = [
    {
      label: 'Projects',
      value: stats.projects,
      color: 'text-accent',
      bar: 'bg-accent',
      border: 'hover:border-accent/60',
      route: '/admin/projects',
      hint: 'Portfolio items'
    },
    {
      label: 'Skills',
      value: stats.skills,
      color: 'text-green',
      bar: 'bg-green',
      border: 'hover:border-green/60',
      route: '/admin/skills',
      hint: 'Tech stack tags'
    },
    {
      label: 'Certifications',
      value: stats.certifications,
      color: 'text-yellow',
      bar: 'bg-yellow',
      border: 'hover:border-yellow/60',
      route: '/admin/certifications',
      hint: 'Verified credentials'
    },
    {
      label: 'Achievements',
      value: stats.achievements,
      color: 'text-accent',
      bar: 'bg-accent',
      border: 'hover:border-accent/60',
      route: '/admin/achievements',
      hint: 'Milestones & awards'
    }
  ];

  const visitorCards = [
    { label: 'Page views', color: 'text-accent', counts: visitors?.page_view },
    { label: 'CV downloads', color: 'text-green', counts: visitors?.cv_download }
  ];

  // Values from schema.sql that visitors should not see
  const isReal = (value) => hasValidUrl(value) && !/example\.com|yourusername/i.test(value);
  const checklist = [
    { label: 'Profile photo', done: Boolean(settings.avatar_url) },
    { label: 'Bio', done: Boolean(settings.bio), route: '/admin/settings' },
    { label: 'Education', done: educations.length > 0, route: '/admin/education' },
    { label: 'CV', done: hasValidUrl(settings.cv_url), route: '/admin/settings' },
    {
      label: 'Real email, GitHub and LinkedIn',
      done: isReal(settings.email) && isReal(settings.github_url) && isReal(settings.linkedin_url),
      route: '/admin/settings'
    },
    {
      label: 'Every project has a screenshot',
      done: projects.length > 0 && projects.every((p) => hasValidUrl(p.image_url)),
      route: '/admin/projects'
    },
    {
      label: 'Every project has a demo or source link',
      done: projects.length > 0 && projects.every((p) => isReal(p.demo_url) || isReal(p.source_url)),
      route: '/admin/projects'
    },
    {
      label: 'A certification or achievement',
      done: stats.certifications + stats.achievements > 0,
      route: '/admin/certifications'
    },
    { label: 'A timeline post', done: stats.timeline > 0, route: '/admin/timeline' }
  ];
  const recentProjects = projects.slice(0, 3);
  const completedCount = checklist.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / checklist.length) * 100);

  return (
    <div className="w-full space-y-8 pb-8">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-muted mb-1">
            <span className="text-green">$</span> whoami --verbose
          </div>
          <h2 className="text-2xl font-bold text-accent">Overview</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => navigate('/admin/messages')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-colors whitespace-nowrap ${
              stats.unreadMessages > 0
                ? 'bg-yellow/10 border-yellow/50 text-yellow font-bold hover:bg-yellow/20'
                : 'bg-card border-border text-muted hover:border-accent hover:text-text'
            }`}
          >
            Inbox: {stats.unreadMessages} unread
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/timeline', { state: { compose: true } })}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-accent text-bg hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            + New Post
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-surface border border-border text-text hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
          >
            Preview Live ↗
          </button>
        </div>
      </div>

      <StatusBanner status={status} onDismiss={() => setStatus({ type: '', text: '' })} />

      {/* Hero Profile Card */}
      <div className="bg-card border border-border rounded-2xl shadow-xl overflow-hidden">
        {/* Visual Cover Banner */}
        <div
          className="h-28 sm:h-32 w-full relative border-b border-border overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.22), transparent 45%), radial-gradient(circle at 20% 80%, rgba(74, 222, 128, 0.14), transparent 45%), linear-gradient(135deg, #09101D 0%, #111E34 60%, #162642 100%)'
          }}
        >
          {/* Subtle grid overlay */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148, 163, 184, 0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.15) 1px, transparent 1px)',
              backgroundSize: '32px 32px'
            }}
          />

          {/* Terminal window top bar inside cover */}
          <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-4">
            <div className="flex items-center gap-2 bg-bg/70 backdrop-blur-sm border border-border/80 px-3 py-1.5 rounded-full min-w-0 max-w-full">
              <span className="w-2.5 h-2.5 rounded-full bg-red shrink-0" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow shrink-0" />
              <span className="w-2.5 h-2.5 rounded-full bg-green shrink-0" />
              <span className="text-[11px] text-muted ml-1 truncate">
                ~/{(settings.owner_name || 'portfolio').toLowerCase().replace(/\s+/g, '-')}
              </span>
            </div>
          </div>
        </div>

        {/* Profile Body — In-flow layout so avatar never overlaps text */}
        <div className="px-6 sm:px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 relative z-20 mb-6">
            {/* Avatar */}
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
              <div className="w-full h-full rounded-2xl border-4 border-card bg-surface overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.45)] ring-1 ring-accent/40">
                {settings.avatar_url ? (
                  <img
                    src={`${API_URL}${settings.avatar_url}`}
                    alt={settings.owner_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-accent bg-gradient-to-br from-surface to-bg">
                    {initials}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-2 sm:pt-0">
              <label className="px-4 py-2 rounded-lg text-xs font-bold bg-surface border border-border text-text hover:border-accent hover:text-accent transition-colors cursor-pointer whitespace-nowrap">
                {uploading ? 'Uploading...' : settings.avatar_url ? 'Change Photo' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                />
              </label>
              {settings.avatar_url && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-surface border border-border text-red hover:border-red transition-colors whitespace-nowrap"
                >
                  Remove Photo
                </button>
              )}
              <button
                onClick={() => navigate('/admin/settings')}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-accent text-bg hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Edit Profile
              </button>
            </div>
          </div>

          {/* Identity & Details */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text tracking-tight">
              {settings.owner_name}
            </h1>
            <p className="text-accent text-sm mt-1 flex items-center gap-2">
              <span className="text-green">→</span>
              <span>{settings.role_title}</span>
            </p>

            {/* Metadata Pills */}
            <div className="flex flex-wrap gap-2 mt-4">
              {getCurrentEducations(educations).map((item) => (
                <span
                  key={item.id}
                  className="text-xs bg-surface border border-border px-3 py-1 rounded-full text-muted max-w-full truncate"
                >
                  🎓 {[getStudyName(item), item.school].filter(Boolean).join(' · ')}
                </span>
              ))}
              {settings.location && (
                <span className="text-xs bg-surface border border-border px-3 py-1 rounded-full text-muted max-w-full truncate">
                  📍 {settings.location}
                </span>
              )}
              {settings.email && (
                <span className="text-xs bg-surface border border-border px-3 py-1 rounded-full text-muted max-w-full truncate">
                  ✉ {settings.email}
                </span>
              )}
            </div>

            {/* Bio */}
            <p className="text-muted text-sm mt-4 max-w-2xl leading-relaxed border-l-2 border-accent/50 pl-4">
              {settings.bio || 'No bio yet. Add one in Settings to introduce yourself.'}
            </p>
          </div>
        </div>
      </div>

      {/* Visitor Stats */}
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
          <h3 className="text-base font-bold text-text">Visitors</h3>
          <p className="text-[11px] text-muted">Your own visits are not counted while you are logged in</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {visitorCards.map(({ label, color, counts }) => (
            <div key={label} className="bg-surface border border-border rounded-lg p-4">
              <div className="text-xs text-muted uppercase tracking-wider mb-2">{label}</div>
              <div className={`text-3xl font-bold ${color} mb-1`}>{counts ? counts.total.toLocaleString('en-US') : '—'}</div>
              <div className="text-[11px] text-muted">
                {counts
                  ? `Today ${counts.today.toLocaleString('en-US')} · Last 7 days ${counts.week.toLocaleString('en-US')}`
                  : 'Could not load the numbers'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Visual Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            onClick={() => card.route && navigate(card.route)}
            className={`bg-card border border-border rounded-xl p-5 transition-all ${
              card.route ? `cursor-pointer hover:-translate-y-0.5 ${card.border}` : ''
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted uppercase tracking-wider">{card.label}</span>
              <span className={`w-2 h-2 rounded-full ${card.bar}`} />
            </div>
            <div className={`text-3xl font-bold ${card.color} mb-1`}>{card.value}</div>
            <div className="text-[11px] text-muted">{card.hint}</div>
          </div>
        ))}
      </div>

      {/* Lower Visual Section: Readiness + Recent Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Portfolio Readiness Meter */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-text">Portfolio Readiness</h3>
            <span className="text-xs font-bold text-accent">{completionPct}%</span>
          </div>

          <div className="w-full h-2.5 bg-surface rounded-full overflow-hidden border border-border mb-5">
            <div
              className="h-full bg-gradient-to-r from-accent to-green transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <ul className="space-y-2.5">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-xs">
                <span
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    item.done
                      ? 'bg-green/15 border-green/50 text-green'
                      : 'bg-surface border-border text-muted'
                  }`}
                >
                  {item.done ? '✓' : '·'}
                </span>
                <span className={item.done ? 'text-text' : 'text-muted'}>{item.label}</span>
                {!item.done && item.route && (
                  <button
                    type="button"
                    onClick={() => navigate(item.route)}
                    aria-label={`Add: ${item.label}`}
                    className="ml-auto text-accent hover:underline"
                  >
                    Add →
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Recent Projects Visual List */}
        <div className="bg-card border border-border rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-text">Recent Projects</h3>
              <button
                onClick={() => navigate('/admin/projects')}
                className="text-xs text-accent hover:underline"
              >
                Manage all →
              </button>
            </div>

            {recentProjects.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">
                No projects yet. Add your first project to showcase it here.
              </p>
            ) : (
              <div className="space-y-3">
                {recentProjects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => navigate('/admin/projects')}
                    className="flex items-center gap-3 p-3 rounded-lg bg-surface border border-border hover:border-accent/50 transition-colors cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-lg bg-bg border border-border overflow-hidden shrink-0 flex items-center justify-center text-xs text-accent font-bold">
                      {project.image_url ? (
                        <img
                          src={`${API_URL}${project.image_url}`}
                          alt={project.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        '</>'
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-text truncate">{project.title}</div>
                      <div className="text-[11px] text-muted truncate">
                        {Array.isArray(project.tags) ? project.tags.join(' · ') : ''}
                      </div>
                    </div>
                    <span className="text-xs text-muted">↗</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-border">
            <button
              onClick={() => navigate('/admin/timeline')}
              className="p-2.5 rounded-lg bg-surface border border-border text-xs text-left hover:border-accent/50 transition-colors"
            >
              <span className="text-accent font-bold block">+ Timeline</span>
              <span className="text-muted text-[11px]">{stats.timeline} posts</span>
            </button>
            <button
              onClick={() => navigate('/admin/certifications')}
              className="p-2.5 rounded-lg bg-surface border border-border text-xs text-left hover:border-accent/50 transition-colors"
            >
              <span className="text-yellow font-bold block">+ Certs</span>
              <span className="text-muted text-[11px]">{stats.certifications} saved</span>
            </button>
            <button
              onClick={() => navigate('/admin/achievements')}
              className="p-2.5 rounded-lg bg-surface border border-border text-xs text-left hover:border-accent/50 transition-colors"
            >
              <span className="text-green font-bold block">+ Awards</span>
              <span className="text-muted text-[11px]">{stats.achievements} saved</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Timeline Feed */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-border">
          <div>
            <h3 className="text-base font-bold text-text">Recent Timeline Activity</h3>
            <p className="text-[11px] text-muted mt-0.5">
              Latest updates published to your public developer timeline ({stats.timeline} total)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin/timeline')}
              className="text-xs text-accent hover:underline"
            >
              Manage all →
            </button>
          </div>
        </div>

        {recentTimeline.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-muted">
              No timeline posts yet. Share what you learned, built, or achieved!
            </p>
            <button
              onClick={() => navigate('/admin/timeline')}
              className="px-4 py-2 rounded-lg bg-accent text-bg text-xs font-bold hover:opacity-90"
            >
              + Add First Timeline Post
            </button>
          </div>
        ) : (
          <div className="relative space-y-4 sm:pl-6 sm:border-l sm:border-border">
            {recentTimeline.map((post) => {
              const meta = getTimelineCategoryMeta(post.category);
              const imageUrl = resolveMediaUrl(post.image_url);
              return (
                <div
                  key={post.id}
                  onClick={() => navigate('/admin/timeline')}
                  className="relative bg-surface border border-border rounded-lg p-4 hover:border-accent/50 transition-colors cursor-pointer flex flex-col sm:flex-row gap-4 items-start"
                >
                  <span className="hidden sm:block absolute -left-[29px] top-5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-card" />

                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt={post.title}
                      className="w-full sm:w-24 h-28 sm:h-16 object-cover rounded border border-border shrink-0"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${meta.terminalClass}`}>
                        {meta.terminalTag}
                      </span>
                      <span className="text-[11px] text-accent">
                        {formatDate(post.event_date)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-text truncate">{post.title}</h4>
                    <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                      {post.content}
                    </p>
                    {Array.isArray(post.tags) && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {post.tags.map((tag) => (
                          <span key={tag} className="text-[11px] text-accent">
                            [{tag}]
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
