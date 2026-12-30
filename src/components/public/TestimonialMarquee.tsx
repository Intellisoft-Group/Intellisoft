export type TestimonialItem = {
  author: string;
  role: string;
  quote: string;
};

function TestimonialCard({
  item,
  clone = false,
}: {
  item: TestimonialItem;
  clone?: boolean;
}) {
  return (
    <article
      className="testimonial-card"
      {...(clone ? { "data-marquee-clone": "1", "aria-hidden": true } : {})}
    >
      <blockquote>{item.quote}</blockquote>
      <div className="testimonial-author">{item.author}</div>
      <div className="testimonial-role">{item.role}</div>
    </article>
  );
}

/** SSR-stable marquee — clones always present; motion gated by CSS prefers-reduced-motion */
export function TestimonialMarquee({ items }: { items: TestimonialItem[] }) {
  if (!items.length) return null;

  return (
    <div className="testimonial-wrap">
      <div className="testimonial-viewport">
        <div className="testimonial-track is-marquee">
          {items.map((item) => (
            <TestimonialCard key={`${item.author}-${item.role}`} item={item} />
          ))}
          {items.map((item) => (
            <TestimonialCard
              key={`clone-${item.author}-${item.role}`}
              item={item}
              clone
            />
          ))}
        </div>
      </div>
    </div>
  );
}
