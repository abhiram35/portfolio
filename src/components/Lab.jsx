import { Component, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { hackathons, projects } from '../data/projects.js';

const DEMOS = {
  ledger: lazy(() => import('./demos/LedgerDemo.jsx')),
  detector: lazy(() => import('./demos/DetectorDemo.jsx')),
  regression: lazy(() => import('./demos/RegressionDemo.jsx')),
  recs: lazy(() => import('./demos/RecsDemo.jsx')),
  rl: lazy(() => import('./demos/RlDemo.jsx')),
  fraud: lazy(() => import('./demos/FraudDemo.jsx')),
};

// If a demo throws, show a small reset panel in its place instead of blanking the whole page.
class DemoBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.error('Demo crashed:', err);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="demo demo-loading mono" role="alert">
        <p>This demo hit an error.</p>
        <button type="button" className="btn btn-sm" onClick={() => this.setState({ failed: false })}>
          Restart demo
        </button>
      </div>
    );
  }
}

const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function Experiment({ item, index, group }) {
  const Demo = item.demo && DEMOS[item.demo];
  const num = String(index + 1).padStart(2, '0');
  return (
    <motion.article
      id={slug(item.title)}
      className={`exp${Demo ? '' : ' exp-plain'}`}
      aria-labelledby={`exp-${num}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="exp-copy">
        <p className="eyebrow mono">
          exp_{num} · {group} · {item.kind}
        </p>
        <h3 id={`exp-${num}`} className="exp-title">{item.title}</h3>
        <p className="exp-desc">{item.description}</p>
        {item.results?.length > 0 && (
          <dl className="results">
            {item.results.map((r) => (
              <div key={r.label}>
                <dt className="sr-only">{r.label}</dt>
                <dd>
                  <span className="result-value">{r.value}</span>
                  <span className="result-label" aria-hidden="true">{r.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
        {item.details && <p className="exp-details">{item.details}</p>}
        {item.tags?.length > 0 && (
          <ul className="tags" aria-label="Built with">
            {item.tags.map((t) => <li key={t}>{t}</li>)}
          </ul>
        )}
        {item.github && (
          <a className="link-out" href={item.github} target="_blank" rel="noopener noreferrer">
            Source on GitHub <ArrowUpRight size={15} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
      {Demo && (
        <div className="exp-demo">
          <div className="demo-head mono" aria-hidden="true">
            <span className="live">● live</span> runs in your browser
          </div>
          <DemoBoundary>
            <Suspense fallback={<div className="demo demo-loading mono">loading demo…</div>}>
              <Demo />
            </Suspense>
          </DemoBoundary>
        </div>
      )}
    </motion.article>
  );
}

export default function Lab() {
  // One list across projects and hackathons, strongest first (see `rank` in data/projects.js).
  const all = [
    ...projects.map((p) => ({ item: p, group: 'project' })),
    ...hackathons.map((h) => ({ item: h, group: 'hackathon' })),
  ].sort((a, b) => (a.item.rank ?? 99) - (b.item.rank ?? 99));
  return (
    <section id="lab" aria-labelledby="lab-title" className="wrap section">
      <header className="section-head">
        <p className="eyebrow mono">/lab</p>
        <h2 id="lab-title" className="section-title">Don't read about my projects. Run them.</h2>
        <p className="section-intro">
          Each experiment below is a small, working piece of the real project, rebuilt to run in your browser. Poke at it,
          then read how the full version is built.
        </p>
        <nav aria-label="Jump to a project">
          <ol className="jump mono">
            {all.map(({ item }, i) => (
              <li key={item.title}>
                <a href={`#${slug(item.title)}`}>
                  <span className="jump-num">{String(i + 1).padStart(2, '0')}</span> {item.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </header>
      <div className="exps">
        {all.map(({ item, group }, i) => (
          <Experiment key={item.title} item={item} index={i} group={group} />
        ))}
      </div>
    </section>
  );
}
