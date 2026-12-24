import Link from "next/link";
import { indiaPublicPath, listPublishedIndiaPages, publicCitySlug } from "@/lib/india-pages";
import { PRIORITY_CITY_URLS } from "@/lib/india-priority-cities";

export async function MajorCityLinks({
  serviceSlug,
  serviceLabel,
}: {
  serviceSlug?: string;
  serviceLabel?: string;
}) {
  const pages = await listPublishedIndiaPages();
  const links = PRIORITY_CITY_URLS.map((cityUrl) => {
    const citySlug = cityUrl.split("/").filter(Boolean).pop() || "";
    const page = serviceSlug
      ? pages.find(
          (item) => item.pageType === "city_service" && item.serviceSlug === serviceSlug && publicCitySlug(item) === citySlug
        )
      : pages.find((item) => item.url === cityUrl);
    if (!page) return null;
    const city = page.cityName || page.stateName;
    if (!city) return null;
    return {
      href: indiaPublicPath(page.url),
      label: serviceLabel ? `${serviceLabel} in ${city}` : city,
    };
  }).filter((item): item is { href: string; label: string } => Boolean(item));

  if (!links.length) return null;

  return (
    <section className="section major-city-links" aria-labelledby="major-city-links-heading">
      <div className="container">
        <div className="svc-block">
          <h2 id="major-city-links-heading">
            {serviceLabel ? `${serviceLabel} in major cities` : "Technology services in major cities"}
          </h2>
          <p className="india-section-lead">
            {serviceLabel
              ? `Open the ${serviceLabel.toLowerCase()} page written for businesses in that city.`
              : "Open a city page for local services."}
          </p>
          <ul className="india-metro-list">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
