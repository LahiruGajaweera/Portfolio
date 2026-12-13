import { useEffect, useState } from 'react';
import { getSettings, getSkills, getProjects, getCertifications, getAchievements } from '../api';

import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Certifications from '../components/Certifications';
import Achievements from '../components/Achievements';
import Contact from '../components/Contact';
import Footer from '../components/Footer';

import BrutalistNavbar from '../components/brutalist/BrutalistNavbar';
import BrutalistHero from '../components/brutalist/BrutalistHero';
import BrutalistSkills from '../components/brutalist/BrutalistSkills';
import BrutalistProjects from '../components/brutalist/BrutalistProjects';
import BrutalistCertifications from '../components/brutalist/BrutalistCertifications';
import BrutalistAchievements from '../components/brutalist/BrutalistAchievements';
import BrutalistContact from '../components/brutalist/BrutalistContact';
import BrutalistFooter from '../components/brutalist/BrutalistFooter';

export default function Public() {
  const [data, setData] = useState({ settings: null, skills: [], projects: [], certifications: [], achievements: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getSettings(), getSkills(), getProjects(), getCertifications(), getAchievements()])
      .then(([settings, skills, projects, certifications, achievements]) => {
        setData({ settings, skills, projects, certifications, achievements });
        if (settings?.site_title) document.title = settings.site_title;
        setLoading(false);
      }).catch(err => { console.error(err); setLoading(false); });
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#0B1220] text-[#22D3EE] font-mono">Loading...</div>;

  if (data.settings?.active_theme === 'brutalist') {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex flex-col">
        <BrutalistNavbar settings={data.settings} />
        <main className="flex-1">
          <BrutalistHero settings={data.settings} />
          <BrutalistSkills skills={data.skills} />
          <BrutalistProjects projects={data.projects} />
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
        <Certifications certifications={data.certifications} />
        <Achievements achievements={data.achievements} />
        <Contact settings={data.settings} />
      </main>
      <Footer settings={data.settings} />
    </div>
  );
}
