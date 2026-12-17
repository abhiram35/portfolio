import { useState } from 'react';

// Content-based recommendations: each film is a vector of genre weights, ranked by cosine similarity.
const GENRES = ['action', 'sci-fi', 'drama', 'comedy', 'romance', 'thriller', 'animation'];
const MOVIES = [
  ['Inception', [0.7, 0.9, 0.5, 0, 0.1, 0.8, 0]],
  ['Interstellar', [0.3, 1, 0.8, 0, 0.2, 0.3, 0]],
  ['The Dark Knight', [1, 0.1, 0.6, 0, 0, 0.9, 0]],
  ['3 Idiots', [0, 0, 0.8, 0.9, 0.4, 0, 0]],
  ['Spirited Away', [0.2, 0.3, 0.5, 0.2, 0.1, 0, 1]],
  ['La La Land', [0, 0, 0.7, 0.4, 1, 0, 0]],
  ['Mad Max: Fury Road', [1, 0.6, 0.2, 0, 0, 0.6, 0]],
  ['Your Name', [0, 0.4, 0.6, 0.2, 0.9, 0, 1]],
  ['Zindagi Na Milegi Dobara', [0.1, 0, 0.7, 0.7, 0.6, 0, 0]],
  ['The Matrix', [0.9, 1, 0.3, 0, 0.1, 0.7, 0]],
];

const norm = (v) => Math.hypot(...v);
const cosine = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / (norm(a) * norm(b));

export default function RecsDemo() {
  const [pick, setPick] = useState(0);
  const [, vec] = MOVIES[pick];
  const ranked = MOVIES.map(([title, v], i) => ({ title, i, s: cosine(vec, v) }))
    .filter((m) => m.i !== pick)
    .sort((a, b) => b.s - a.s)
    .slice(0, 4);

  return (
    <div className="demo">
      <label className="select">
        <span className="mono">because you liked</span>
        <select value={pick} onChange={(e) => setPick(+e.target.value)}>
          {MOVIES.map(([title], i) => (
            <option key={title} value={i}>{title}</option>
          ))}
        </select>
      </label>
      <div className="genres mono" aria-label="Genre vector">
        {GENRES.map((g, i) => (
          <span key={g} style={{ '--w': vec[i] }}>{g}</span>
        ))}
      </div>
      <ol className="recs" aria-live="polite">
        {ranked.map((m) => (
          <li key={m.title}>
            <span className="recs-title">{m.title}</span>
            <span className="recs-bar" style={{ '--s': m.s }} aria-hidden="true" />
            <span className="mono">{m.s.toFixed(2)}</span>
          </li>
        ))}
      </ol>
      <p className="demo-note">Cosine similarity over hand-made genre vectors for 10 films. The real project vectorises full movie metadata with scikit-learn.</p>
    </div>
  );
}
