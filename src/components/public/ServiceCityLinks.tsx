import Link from "next/link";
import { indiaPublicPath, listPublishedCityServices } from "@/lib/india-pages";

export async function ServiceCityLinks({ serviceSlug, serviceName }: { serviceSlug: string; serviceName: string }) {
  const pages = await listPublishedCityServices(serviceSlug);
  if (!pages.length) return null;
  const label = serviceName.replace(/\s+services$/i, "").replace(/\s+company$/i, "");
  const groups = new Map<string, typeof pages>();
  for (const page of pages) {
    const state = page.stateName || "India";
    const list = groups.get(state) || [];
    list.push(page);
    groups.set(state, list);
  }
  const ordered = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <section className="section svc-detail-section india-city-links-section">
      <div className="container">
        <div className="svc-block">
          <h2>{label} by city</h2>
          <p className="india-section-lead">
            City pages describe how this service is planned for local industries, languages and buying habits.
          </p>
          <div className="india-state-groups">
            {ordered.map(([state, items]) => (
              <div className="india-state-group" key={state}>
                <h3>{state}</h3>
                <ul className="svc-hub-list india-city-link-list">
                  {items
                    .slice()
                    .sort((a, b) => (a.cityName || "").localeCompare(b.cityName || ""))
                    .map((page) => (
                      <li key={page.url}>
                        <Link href={indiaPublicPath(page.url)}>
                          {label} in {page.cityName}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
