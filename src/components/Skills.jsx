import { skills } from '../data/skills.js';

// Skills as the requirements file of a project called "me". The last group in skills.js is
// what I'm still learning, so it's shown as not yet pinned.
export default function Skills() {
  const last = skills.length - 1;
  return (
    <section id="skills" aria-labelledby="skills-title" className="wrap section">
      <header className="section-head">
        <p className="eyebrow mono">/stack</p>
        <h2 id="skills-title" className="section-title">What I build with</h2>
      </header>
      <div className="file">
        <div className="file-tab mono" aria-hidden="true">requirements.txt</div>
        <pre className="file-body mono" aria-label="Skills, grouped by category">
          {skills.map((s, i) => (
            <span key={s.category} className="file-group">
              <span className="c-comment"># {s.category}{i === last ? ' (installing…)' : ''}</span>
              {'\n'}
              {s.items.map((it) => (
                <span key={it} className={i === last ? 'c-pending' : 'c-pkg'}>
                  {it}
                  {'\n'}
                </span>
              ))}
              {'\n'}
            </span>
          ))}
        </pre>
      </div>
    </section>
  );
}
