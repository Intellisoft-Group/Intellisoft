export function MaintenanceView() {
  return (
    <main className="maintenance-page">
      <div className="maintenance-card">
        <img
          className="maintenance-logo"
          src="/assets/images/logo.svg"
          alt="Intellisoft"
          width={168}
          height={40}
          decoding="async"
        />
        <p className="maintenance-kicker">Scheduled maintenance</p>
        <h1>Website temporarily unavailable</h1>
        <p className="maintenance-copy">
          The site is offline while scheduled maintenance is completed.
        </p>
      </div>
    </main>
  );
}
