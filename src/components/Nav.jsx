import { site, hero } from '../data/site.js';

const LINKS = [
  { href: '#lab', label: 'lab' },
  { href: '#skills', label: 'stack' },
  { href: '#contact', label: 'contact' },
];

export default function Nav() {
  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <a href="#top" className="nav-brand mono" aria-label={`${site.name}, back to top`}>
          <span className="nav-mark" aria-hidden="true">{site.initials}</span>
          abhi<span className="dim">@lab</span>
        </a>
        <nav aria-label="Sections">
          <ul className="nav-links mono">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href}>/{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <span className="nav-status mono" title={hero.available}>
          <span className="dot" aria-hidden="true" /> open to roles
        </span>
      </div>
    </header>
  );
}
