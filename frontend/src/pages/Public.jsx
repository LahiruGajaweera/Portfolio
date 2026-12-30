import { useCallback, useEffect, useState } from 'react';
import { getSettings, getSkills, getProjects, getTimeline, getExperiences, getEducations, getCertifications, getAchievements } from '../api';
import { applySiteMeta } from '../utils/site';

import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Terminal from '../components/Terminal';
import Reveal from '../components/Reveal';
import About, { hasAboutContent } from '../components/About';
import Experience from '../components/Experience';
import Education from '../components/Education';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Timeline from '../components/Timeline';
import Certifications from '../components/Certifications';
import Achievements from '../components/Achievements';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

export default function Public() {
  const [data, setData] = useState({
    settings: null,
    skills: [],
    projects: [],
    timeline: [],
    experiences: [],
    educations: [],
    certifications: [],
    achievements: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPortfolio = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([
      getSettings(),
      getSkills(),
      getProjects(),
      getTimeline(),
      getExperiences(),
      getEducations(),
      getCertifications(),
      getAchievements()
    ])
      .then(([settings, skills, projects, timeline, experiences, educations, certifications, achievements]) => {
        setData({ settings, skills, projects, timeline, experiences, educations, certifications, achievements });
        applySiteMeta(settings);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#22D3EE] font-mono">
        Loading...
      </div>
    );
  }

  if (error || !data.settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text font-mono p-6">
        <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-red text-sm font-bold">✗ Connection Error</div>
          <p className="text-xs text-muted">
            Unable to load portfolio data right now. Please check that the API server is running.
          </p>
          <button
            type="button"
            onClick={loadPortfolio}
            className="px-5 py-2.5 rounded bg-accent text-bg text-xs font-bold hover:bg-[#67E8F9] transition-colors"
          >
            $ ./retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-text font-mono selection:bg-accent selection:text-bg flex flex-col">
      <Navbar
        settings={data.settings}
        sections={{
          about: hasAboutContent(data.settings, data.educations),
          experience: data.experiences.length > 0,
          education: data.educations.length > 0,
          skills: data.skills.length > 0,
          projects: data.projects.length > 0,
          timeline: data.timeline.length > 0,
          certs: data.certifications.length > 0,
          achievements: data.achievements.length > 0
        }}
      />
      <main className="flex-1">
        <Hero settings={data.settings}>
          <Terminal data={data} />
        </Hero>
        <Reveal>
          <About settings={data.settings} educations={data.educations} />
        </Reveal>
        <Reveal>
          <Experience experiences={data.experiences} />
        </Reveal>
        <Reveal>
          <Education educations={data.educations} />
        </Reveal>
        <Reveal>
          <Skills skills={data.skills} projects={data.projects} />
        </Reveal>
        <Reveal>
          <Projects projects={data.projects} />
        </Reveal>
        <Reveal>
          <Timeline posts={data.timeline} />
        </Reveal>
        <Reveal>
          <Certifications certifications={data.certifications} />
        </Reveal>
        <Reveal>
          <Achievements achievements={data.achievements} />
        </Reveal>
        <Reveal>
          <Contact settings={data.settings} />
        </Reveal>
      </main>
      <Footer settings={data.settings} />
    </div>
  );
}
