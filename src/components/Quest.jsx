import { ArrowUpRight } from 'lucide-react';

// A project shown as a quest: label, title, what it does, how it's built, loot (tags) and a link.
export default function Quest({ item, tag, tagStyle, heading: Heading = 'h2', compact }) {
  return (
    <article className={compact ? 'quest quest-compact' : 'quest'}>
      {tag && <span className={`tag${tagStyle === 'pink' ? ' tag-pink' : ''}`}>{tag}</span>}
      <Heading className={compact ? 'title-sm' : 'title-lg'}>{item.title}</Heading>
      <p className="kind">{item.kind}</p>
      <p>{item.description}</p>
      {item.details && !compact && <p className="details">{item.details}</p>}
      {item.tags?.length > 0 && (
        <ul className="loot" aria-label="Built with">
          {item.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {item.github && (
        <a className="btn" href={item.github} target="_blank" rel="noopener noreferrer">
          View on GitHub <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </article>
  );
}
