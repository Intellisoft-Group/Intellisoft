function FaqAnswer({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(\/[^)\s]+\))/g);
  return (
    <p>
      {parts.map((part, index) => {
        const match = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/);
        if (!match) return part;
        return (
          <a key={`${match[2]}-${index}`} href={match[2]}>
            {match[1]}
          </a>
        );
      })}
    </p>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="faq-list">
      {items.map((item) => (
        <details className="faq-item" key={item.q}>
          <summary>{item.q}</summary>
          <FaqAnswer text={item.a} />
        </details>
      ))}
    </div>
  );
}
