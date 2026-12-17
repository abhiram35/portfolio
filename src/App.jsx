import { useCallback, useEffect, useMemo, useState } from 'react';
import { projects, hackathons } from './data/projects.js';
import { site } from './data/site.js';
import FxLayer from './components/FxLayer.jsx';
import ChapterNav from './components/ChapterNav.jsx';
import Chapter from './components/Chapter.jsx';
import Hero from './components/Hero.jsx';
import Quest from './components/Quest.jsx';
import Skills from './components/Skills.jsx';
import Contact from './components/Contact.jsx';
import Toast from './components/Toast.jsx';

// Builds the scroll chapters from the data files. Each chapter names the particle shape it shows.
function useChapters() {
  return useMemo(() => {
    const main = projects.filter((p) => p.quest === 'main');
    const side = projects.filter((p) => p.quest !== 'main');
    const list = [{ id: 'spawn', label: 'Introduction', short: 'Spawn', shape: 'avatar' }];
    main.forEach((p) => list.push({ id: slug(p.title), label: p.title, short: p.short || p.title.split(' ')[0], shape: p.shape || 'ledger', project: p }));
    if (side.length) list.push({ id: 'side-quests', label: 'Side quests', short: 'Side', shape: 'side', items: side });
    if (hackathons.length) list.push({ id: 'hackathons', label: 'Hackathons', short: 'Raids', shape: 'raid', items: hackathons });
    list.push({ id: 'skills', label: 'Skills', short: 'Skills', shape: 'tree' });
    list.push({ id: 'contact', label: 'Contact', short: 'Party', shape: 'portal' });
    return list;
  }, []);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// The active chapter is the last one whose top has passed the middle of the screen.
function useActiveChapter(ids) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = scrollY + innerHeight * 0.5;
      let idx = 0;
      ids.forEach((id, i) => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= mid) idx = i;
      });
      setActive(idx);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [ids]);
  return active;
}

export default function App() {
  const chapters = useChapters();
  const ids = useMemo(() => chapters.map((c) => c.id), [chapters]);
  const active = useActiveChapter(ids);
  const [toast, setToast] = useState(null);
  const dismiss = useCallback(() => setToast(null), []);

  const go = useCallback(
    (i) => {
      const idx = i < 0 ? chapters.length + i : i;
      const el = document.getElementById(chapters[idx]?.id);
      if (!el) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    },
    [chapters]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key) && +e.key < chapters.length) go(+e.key);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [chapters, go]);

  const onCast = useCallback((lvl) => setToast({ type: 'achievement', message: `Spell cast · level ${lvl} unlocked` }), []);

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <FxLayer shape={chapters[active].shape} level={active} onCast={onCast} />
      <ChapterNav chapters={chapters} active={active} onGo={go} />

      <main id="main">
        {chapters.map((c, i) => (
          <Chapter key={c.id} id={c.id} label={c.label} active={i === active}>
            {c.id === 'spawn' && <Hero onGo={go} />}
            {c.project && <Quest item={c.project} tag="Main quest · Rank S" />}
            {c.items && (
              <>
                <span className={`tag${c.shape === 'raid' ? ' tag-pink' : ''}`}>
                  {c.shape === 'raid' ? 'Boss raids · Hackathons' : 'Side quests'}
                </span>
                <h2 className="title-lg">{c.shape === 'raid' ? 'Built against the clock' : 'Smaller builds, same loop'}</h2>
                <div className="quest-list">
                  {c.items.map((p) => (
                    <Quest key={p.title} item={p} heading="h3" compact />
                  ))}
                </div>
              </>
            )}
            {c.id === 'skills' && <Skills />}
            {c.id === 'contact' && (
              <>
                <Contact notify={setToast} />
                <footer className="foot">
                  © {new Date().getFullYear()} {site.name} · {site.location} · Updated {site.updated}
                </footer>
              </>
            )}
          </Chapter>
        ))}
      </main>

      <Toast toast={toast} onDismiss={dismiss} />
    </>
  );
}
