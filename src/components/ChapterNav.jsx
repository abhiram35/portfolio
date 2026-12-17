// Game-style chapter slots. Number keys 0-9 jump too (handled in App).
export default function ChapterNav({ chapters, active, onGo }) {
  return (
    <nav className="slots" aria-label="Chapters">
      {chapters.map((c, i) => (
        <button
          key={c.id}
          type="button"
          className="slot"
          aria-label={`${i}: ${c.label}`}
          aria-current={i === active ? 'true' : undefined}
          onClick={() => onGo(i)}
        >
          {i}
          <small>{c.short}</small>
        </button>
      ))}
    </nav>
  );
}
