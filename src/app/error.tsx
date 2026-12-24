"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 640, padding: "64px 0" }}>
        <h1>Something went wrong</h1>
        <p>The page could not be loaded. Please try again.</p>
        <button className="btn btn-primary" type="button" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </main>
  );
}
