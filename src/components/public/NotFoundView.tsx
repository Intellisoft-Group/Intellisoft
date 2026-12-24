import Link from "next/link";

export function NotFoundView() {
  return (
    <main data-page="not-found">
      <section className="section not-found-panel">
        <div className="container">
          <h1>Page not found</h1>
          <p>The page you requested is unavailable. It may have been moved, or the address may be incorrect.</p>
          <div className="cta-actions">
            <Link className="btn btn-primary" href="/">
              Back to home
            </Link>
            <Link className="btn btn-secondary" href="/services">
              Explore services
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
