import { useCallback, useEffect, useState } from 'react';
import { getSettings, getSkills, getProjects, getTimeline, getCertifications, getAchievements } from '../api';
import { applySiteMeta } from '../utils/site';

import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Timeline from '../components/Timeline';
import Certifications from '../components/Certifications';
import Achievements from '../components/Achievements';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

import BrutalistNavbar from '../components/brutalist/BrutalistNavbar';
import BrutalistHero from '../components/brutalist/BrutalistHero';
import BrutalistSkills from '../components/brutalist/BrutalistSkills';
import BrutalistProjects from '../components/brutalist/BrutalistProjects';
import BrutalistTimeline from '../components/brutalist/BrutalistTimeline';
import BrutalistCertifications from '../components/brutalist/BrutalistCertifications';
import BrutalistAchievements from '../components/brutalist/BrutalistAchievements';
import BrutalistContact from '../components/brutalist/BrutalistContact';
import BrutalistFooter from '../components/brutalist/BrutalistFooter';

export default function Public() {
  const [data, setData] = useState({
    settings: null,
    skills: [],
    projects: [],
    timeline: [],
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
      getCertifications(),
      getAchievements()
    ])
      .then(([settings, skills, projects, timeline, certifications, achievements]) => {
        setData({ settings, skills, projects, timeline, certifications, achievements });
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

  if (data.settings?.active_theme === 'brutalist') {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex flex-col">
        <BrutalistNavbar settings={data.settings} />
        <main className="flex-1">
          <BrutalistHero settings={data.settings} />
          <BrutalistSkills skills={data.skills} />
          <BrutalistProjects projects={data.projects} />
          <BrutalistTimeline posts={data.timeline} />
          <BrutalistCertifications certifications={data.certifications} />
          <BrutalistAchievements achievements={data.achievements} />
          <BrutalistContact settings={data.settings} />
        </main>
        <BrutalistFooter settings={data.settings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-text font-mono selection:bg-accent selection:text-bg flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero settings={data.settings} />
        <About settings={data.settings} />
        <Skills skills={data.skills} />
        <Projects projects={data.projects} />
        <Timeline posts={data.timeline} />
        <Certifications certifications={data.certifications} />
        <Achievements achievements={data.achievements} />
        <Contact settings={data.settings} />
      </main>
      <Footer settings={data.settings} />
    </div>
  );
}
