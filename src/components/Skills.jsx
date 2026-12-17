import { skills } from '../data/skills.js';

// The last category in skills.js is what's still being learned, so it shows as "unlocking".
export default function Skills() {
  return (
    <>
      <span className="tag">Skill tree</span>
      <h2 className="title-lg">Unlocked abilities</h2>
      <ul className="tree">
        {skills.map((s, i) => {
          const locked = i === skills.length - 1;
          return (
            <li key={s.category} className={locked ? 'locked' : undefined}>
              <b>
                {s.category}
                {locked && <span className="sr-only"> (in progress)</span>}
              </b>
              {s.items.join(', ')}
            </li>
          );
        })}
      </ul>
    </>
  );
}
