import { facts, hero, site } from '../data/site.js';

export default function Hero({ onGo }) {
  const [first, ...rest] = site.name.split(' ');
  return (
    <>
      <span className="tag">Player 01 · Class: {hero.playerClass}</span>
      <h1 className="title-xl">
        {first} <span className="text-cy">{rest.join(' ')}</span>
      </h1>
      <p className="lead">
        {hero.headline.join(' ')}
      </p>
      <p>{hero.intro}</p>
      <dl className="stats">
        {facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="status">
        <span className="pulse" aria-hidden="true" />
        {hero.available}
      </p>
      <div className="row">
        <button type="button" className="btn solid" onClick={() => onGo(1)}>
          Open quest log
        </button>
        <button type="button" className="btn" onClick={() => onGo(-1)}>
          Send party invite
        </button>
      </div>
      <p className="hint">Scroll to level up. Press and hold on the background (or hold H) to cast a spell.</p>
    </>
  );
}
