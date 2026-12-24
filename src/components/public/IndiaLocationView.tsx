import Link from "next/link";
import { FaqList } from "@/components/public/FaqList";
import { absUrl, getContent } from "@/lib/content";
import {
  filterPublishedLinks,
  getIndiaBranch,
  INDIA_SERVICE_SLUGS,
  listPublishedIndiaPages,
  indiaPublicPath,
  normalizeIndiaUrl,
  publicCitySlug,
  organiseIndiaBody,
  publishedUrlSet,
  renderIndiaMarkdown,
  splitIntro,
  type IndiaPageRecord,
} from "@/lib/india-pages";
import { INDIA_REGION_ORDER, regionForStateSlug } from "@/lib/india-regions";
import { jsonLd } from "@/lib/json-ld";

const METRO_URLS = [
  "/india/delhi/",
  "/india/maharashtra/mumbai/",
  "/india/karnataka/bengaluru/",
  "/india/telangana/hyderabad/",
  "/india/tamil-nadu/chennai/",
  "/india/west-bengal/kolkata/",
  "/india/maharashtra/pune/",
  "/india/gujarat/ahmedabad/",
];

const SERVICE_LABELS: Record<string, string> = {
  "website-development": "Website development",
  "ecommerce-development": "E-commerce development",
  "mobile-app-development": "Mobile app development",
  "web-application-development": "Web application development",
  "custom-software-development": "Custom software development",
  "crm-erp-development": "CRM and ERP development",
  "ui-ux-design": "UI/UX design",
  "branding-logo-design": "Branding and logo design",
  "digital-marketing": "Digital marketing",
  seo: "SEO services",
};

const SERVICE_BLURBS: Record<string, string> = {
  "website-development": "Business websites planned for search, speed and clear enquiries.",
  "ecommerce-development": "Online stores with Indian payments, GST invoices and shipping.",
  "mobile-app-development": "Android and iOS apps for customers, staff and field teams.",
  "web-application-development": "Portals, dashboards and products that run in the browser.",
  "custom-software-development": "Software built around the way your teams already work.",
  "crm-erp-development": "Sales, stock, operations and accounts in one working system.",
  "ui-ux-design": "Research-led design for websites, apps and internal tools.",
  "branding-logo-design": "Names, logos and identity systems for growing companies.",
  "digital-marketing": "Search, social and paid campaigns measured by qualified leads.",
  seo: "Search visibility for the queries your customers actually use.",
};

function crumbHref(url: string) {
  if (url === "/") return "/";
  return indiaPublicPath(url);
}

function publicHref(url: string) {
  if (!url || url === "/") return "/";
  if (url.startsWith("/india") || url.startsWith("/services/")) return indiaPublicPath(url);
  return url;
}

function placeLabel(page: IndiaPageRecord) {
  return page.cityName || page.stateName || page.h1;
}

function shortLead(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 118) return clean;
  return `${clean.slice(0, 115).replace(/\s+\S*$/, "")}…`;
}

function serviceSlugFromUrl(url: string) {
  const parts = url.split("/").filter(Boolean);
  if (parts[0] === "services" && parts.length >= 3) return parts[1] || "";
  return parts[parts.length - 1] || "";
}

function cityHomeUrl(page: IndiaPageRecord) {
  if (page.pageType === "city") return page.url;
  if (page.citySlug && page.stateSlug && page.stateSlug !== page.citySlug) {
    return `/india/${page.stateSlug}/${page.citySlug}/`;
  }
  if (page.citySlug) return `/india/${page.citySlug}/`;
  return page.url;
}

export async function IndiaLocationView({ page }: { page: IndiaPageRecord }) {
  const published = await publishedUrlSet();
  const allPublished = await listPublishedIndiaPages();
  const organisedBody = organiseIndiaBody(page.bodyMarkdown, page.pageType);
  const { intro, rest } = splitIntro(organisedBody);
  const introHtml = renderIndiaMarkdown(intro, published);
  const bodyHtml = rest ? renderIndiaMarkdown(rest, published) : "";
  const faqs = page.faqs.map((f) => ({ q: f.q, a: f.a }));
  const related = filterPublishedLinks(page.relatedLinks, published);
  const serviceLinks = filterPublishedLinks(page.serviceLinks, published);
  const nearby = page.nearbyCities
    .map((url) => allPublished.find((item) => item.url === normalizeIndiaUrl(url)))
    .filter((item): item is IndiaPageRecord => Boolean(item));
  const branch = page.branchFlag === "from_admin" ? await getIndiaBranch(publicCitySlug(page)) : null;
  const site = await getContent<{ company?: { whatsapp?: string; phone?: string } }>("site");
  const whatsapp = site.company?.whatsapp || "919705134869";
  const hubPages =
    page.listStates || page.pageType === "india_hub"
      ? allPublished.filter(
          (item) =>
            item.url.startsWith("/india/") &&
            item.url !== "/india/" &&
            item.url.split("/").filter(Boolean).length === 2
        )
      : [];
  const cityPages =
    page.listCities && page.stateSlug
      ? allPublished.filter(
          (item) => item.pageType === "city" && item.stateSlug === page.stateSlug && item.url !== page.url
        )
      : [];
  const groupedHub = INDIA_REGION_ORDER.map((region) => ({
    region,
    items: hubPages.filter((item) => regionForStateSlug(item.stateSlug || item.url.split("/")[2]) === region),
  })).filter((group) => group.items.length);
  const otherHub = hubPages.filter(
    (item) => !INDIA_REGION_ORDER.includes(regionForStateSlug(item.stateSlug || item.url.split("/")[2]))
  );
  const metros = METRO_URLS.map((url) => allPublished.find((item) => item.url === url)).filter(
    (item): item is IndiaPageRecord => Boolean(item)
  );
  const citiesForState = (stateSlug: string | null, stateUrl: string) =>
    allPublished
      .filter((item) => item.pageType === "city" && item.stateSlug === stateSlug && item.url !== stateUrl)
      .sort((a, b) => (a.cityName || "").localeCompare(b.cityName || ""));
  const sortedHub = (items: IndiaPageRecord[]) =>
    items.slice().sort((a, b) => (a.stateName || a.cityName || "").localeCompare(b.stateName || b.cityName || ""));
  const cityServices =
    page.pageType === "city_service"
      ? allPublished
          .filter(
            (item) =>
              item.pageType === "city_service" &&
              publicCitySlug(item) === publicCitySlug(page) &&
              item.stateSlug === page.stateSlug
          )
          .sort(
            (a, b) =>
              INDIA_SERVICE_SLUGS.indexOf((a.serviceSlug || "") as (typeof INDIA_SERVICE_SLUGS)[number]) -
              INDIA_SERVICE_SLUGS.indexOf((b.serviceSlug || "") as (typeof INDIA_SERVICE_SLUGS)[number])
          )
      : [];
  const currentServiceLabel = SERVICE_LABELS[page.serviceSlug || ""] || page.serviceName || "This service";
  const placeLine = [page.cityName, page.stateName && page.stateName !== page.cityName ? page.stateName : ""]
    .filter(Boolean)
    .join(", ");

  const canonical = absUrl(indiaPublicPath(page.url).replace(/^\//, ""));
  const sourceCrumbs = page.breadcrumbs.length
    ? page.breadcrumbs
    : [{ name: "Home", url: "/" }, { name: page.h1, url: page.url }];
  const crumbs = sourceCrumbs.filter((crumb, index) => {
    if (crumb.url === "/" || index === sourceCrumbs.length - 1) return true;
    const normalized = normalizeIndiaUrl(crumb.url);
    if (normalized === "/") return true;
    if (!normalized.startsWith("/india/") && normalized !== "/india/") return true;
    return published.has(normalized);
  });

  const eyebrow =
    page.pageType === "city_service"
      ? [page.cityName, page.serviceName].filter(Boolean).join(" · ")
      : page.cityName || page.stateName || "India";

  const graph: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.url === "/" ? absUrl("") : absUrl(indiaPublicPath(crumb.url).replace(/^\//, "")),
      })),
    },
  ];

  if (page.pageType === "city_service") {
    graph.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: page.h1,
      serviceType: page.serviceName || page.h1,
      provider: {
        "@type": "Organization",
        name: "Intellisoft",
        url: "https://www.intellisoft.in",
        logo: "https://www.intellisoft.in/assets/images/logo.svg",
      },
      areaServed: {
        "@type": "City",
        name: page.cityName,
        containedInPlace: page.stateName ? { "@type": "State", name: page.stateName } : undefined,
      },
      url: canonical,
    });
  } else {
    graph.push({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Intellisoft",
      url: "https://www.intellisoft.in",
      areaServed: page.cityName || page.stateName || "India",
    });
    if (branch) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: branch.name,
        address: branch.address,
        telephone: branch.phone || undefined,
        email: branch.email || undefined,
      });
    }
  }

  if (faqs.length) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
        },
      })),
    });
  }

  if (page.pageType === "india_hub" || page.url === "/india/") {
    const hubGraph = graph.filter((node) => node["@type"] !== "FAQPage");
    const hubStates = (items: IndiaPageRecord[]) =>
      sortedHub(items).map((item) => {
        const cities = citiesForState(item.stateSlug, item.url);
        return (
          <section className="india-state-block" key={item.url}>
            <div className="india-state-head">
              <div>
                <Link href={publicHref(item.url)}>{item.stateName || item.cityName || item.h1}</Link>
              </div>
              {cities.length ? (
                <span>
                  {cities.length} {cities.length === 1 ? "city" : "cities"}
                </span>
              ) : null}
            </div>
            {cities.length ? (
              <ul className="india-city-names">
                {cities.map((city) => (
                  <li key={city.url}>
                    <Link href={publicHref(city.url)}>{city.cityName || city.h1}</Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      });

    return (
      <main data-page="india-location" className="india-hub-page">
        {hubGraph.map((node, index) => (
          <script
            key={index}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: jsonLd(node) }}
          />
        ))}

        <section className="page-hero service-hero svc-detail-hero india-hub-hero">
          <div className="container">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              {crumbs.map((crumb, index) => (
                <span key={`${crumb.url}-${index}`}>
                  {index > 0 ? " / " : null}
                  {index === crumbs.length - 1 ? (
                    crumb.name
                  ) : (
                    <Link href={crumbHref(crumb.url)}>{crumb.name}</Link>
                  )}
                </span>
              ))}
            </nav>
            <p className="india-eyebrow">India</p>
            <h1>IT services company in India</h1>
            <p className="service-hero-lead">
              Website, app, software, digital marketing and SEO services, organised by state and city.
            </p>
          </div>
        </section>

        <section className="section svc-detail-section india-hub-directory">
          <div className="container service-content svc-detail">
            {groupedHub.length || otherHub.length ? (
              <div className="svc-block india-directory">
                <h2>States and union territories</h2>
                {groupedHub.map((group) => (
                  <div className="india-region-block" key={group.region}>
                    <h3>{group.region}</h3>
                    <div className="india-state-stack">{hubStates(group.items)}</div>
                  </div>
                ))}
                {otherHub.length ? <div className="india-state-stack">{hubStates(otherHub)}</div> : null}
              </div>
            ) : null}
          </div>
        </section>
      </main>
    );
  }

  const directory = (
    <>
      {metros.length && page.listStates ? (
        <div className="svc-block india-directory">
          <h2>Major business cities</h2>
          <p className="india-section-lead">Open a metro city page, then choose the service you need.</p>
          <ul className="india-metro-list">
            {metros.map((item) => (
              <li key={item.url}>
                <Link href={publicHref(item.url)}>{placeLabel(item)}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {groupedHub.length || otherHub.length ? (
        <div className="svc-block india-directory">
          <h2>States, union territories and cities</h2>
          <p className="india-section-lead">
            Every listed state opens its own page. Each city is linked under its state, and each city page opens the
            service pages for that city.
          </p>
          {groupedHub.map((group) => (
            <div className="india-region-block" key={group.region}>
              <h3>{group.region}</h3>
              <div className="india-state-stack">
                {sortedHub(group.items).map((item) => {
                  const cities = citiesForState(item.stateSlug, item.url);
                  const kind = item.pageType === "city" ? "City" : "State";
                  return (
                    <section className="india-state-block" key={item.url}>
                      <div className="india-state-head">
                        <div>
                          <p className="india-place-kind">{kind}</p>
                          <Link href={publicHref(item.url)}>{item.stateName || item.cityName || item.h1}</Link>
                        </div>
                        <span>
                          {cities.length
                            ? `${cities.length} ${cities.length === 1 ? "city" : "cities"}`
                            : kind === "City"
                              ? "City page"
                              : "State page"}
                        </span>
                      </div>
                      {cities.length ? (
                        <>
                          <p className="india-cities-label">Cities</p>
                          <ul className="india-city-names">
                            {cities.map((city) => (
                              <li key={city.url}>
                                <Link href={publicHref(city.url)}>{city.cityName || city.h1}</Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            </div>
          ))}
          {otherHub.length ? (
            <div className="india-state-stack">
              {sortedHub(otherHub).map((item) => (
                <section className="india-state-block" key={item.url}>
                  <div className="india-state-head">
                    <Link href={publicHref(item.url)}>{item.stateName || item.cityName || item.h1}</Link>
                  </div>
                </section>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {cityPages.length ? (
        <div className="svc-block india-directory">
          <h2>Cities{page.stateName ? ` in ${page.stateName}` : ""}</h2>
          <p className="india-section-lead">Open a city page, then choose the service you need.</p>
          <ul className="india-city-names india-state-city-list">
            {cityPages
              .slice()
              .sort((a, b) => (a.cityName || "").localeCompare(b.cityName || ""))
              .map((city) => (
                <li key={city.url}>
                  <Link href={publicHref(city.url)}>{city.cityName || city.h1}</Link>
                </li>
              ))}
          </ul>
        </div>
      ) : null}

      {serviceLinks.length ? (
        <div className="svc-block india-directory">
          <h2>Services in {page.cityName}</h2>
          <p className="india-section-lead">
            Choose a service to open the page written for businesses in {page.cityName}.
          </p>
          <div className="india-service-grid">
            {serviceLinks.map((link) => {
              const slug = serviceSlugFromUrl(link.url);
              const target = allPublished.find((item) => item.url === link.url);
              return (
                <Link className="india-service" href={publicHref(link.url)} key={link.url}>
                  <strong>{link.text.replace(new RegExp(` in ${page.cityName}$`, "i"), "")}</strong>
                  <span>{SERVICE_BLURBS[slug] || shortLead(target?.metaDescription || link.text)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );

  const prose = (
    <>
      {bodyHtml ? <div className="svc-block india-prose" dangerouslySetInnerHTML={{ __html: bodyHtml }} /> : null}

      {page.areasServed.length ? (
        <div className="svc-block">
          <h2>Areas we serve{page.cityName ? ` in ${page.cityName}` : ""}</h2>
          <div className="tech-chip-row">
            {page.areasServed.map((area) => (
              <span className="tech-chip" key={area}>
                {area}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {page.pageType === "city" && nearby.length ? (
        <div className="svc-block">
          <h2>Nearby cities</h2>
          <ul className="india-city-names india-state-city-list">
            {nearby.map((item) => (
              <li key={item.url}>
                <Link href={publicHref(item.url)}>{item.cityName || item.h1}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {page.caseStudy ? (
        <div className="svc-block">
          <h2>Recent work in {page.cityName || "this city"}</h2>
          <p>{String(page.caseStudy.summary || page.caseStudy.title || "")}</p>
        </div>
      ) : null}

      {faqs.length ? (
        <div className="svc-block">
          <h2>Frequently asked questions</h2>
          <FaqList items={faqs} />
        </div>
      ) : null}

      {page.pageType !== "city" && page.pageType !== "city_service" && (related.length || nearby.length) ? (
        <div className="svc-block">
          <h2>Related pages</h2>
          <ul className="svc-hub-list india-city-link-list">
            {related.map((link) => (
              <li key={link.url}>
                <Link href={publicHref(link.url)}>{link.text}</Link>
              </li>
            ))}
            {nearby.map((item) => (
              <li key={item.url}>
                <Link href={publicHref(item.url)}>{item.cityName || item.h1}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );

  return (
    <main data-page="india-location">
      {graph.map((node, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(node) }}
        />
      ))}

      <section className="page-hero service-hero svc-detail-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.url}-${index}`}>
                {index > 0 ? " / " : null}
                {index === crumbs.length - 1 ? (
                  crumb.name
                ) : (
                  <Link href={crumbHref(crumb.url)}>{crumb.name}</Link>
                )}
              </span>
            ))}
          </nav>
          <p className="india-eyebrow">{eyebrow}</p>
          <h1>{page.h1}</h1>
          {introHtml ? <div className="service-hero-lead india-hero-lead" dangerouslySetInnerHTML={{ __html: introHtml }} /> : null}
          <div className="india-hero-actions">
            <Link className="btn btn-white" href="/enquiry">
              Get a free consultation
            </Link>
            <a className="btn btn-secondary" href={`https://wa.me/${whatsapp}`} rel="noopener noreferrer">
              WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="section svc-detail-section">
        <div className="container service-content svc-detail">
          {directory}

          {page.pageType === "city_service" ? (
            <div className="india-layout">
              <div className="india-layout-main">{prose}</div>
              <aside className="india-aside" aria-label={`${currentServiceLabel} in ${page.cityName}`}>
                <p className="india-aside-kicker">{placeLine}</p>
                <h2>
                  {currentServiceLabel} in {page.cityName}
                </h2>
                <p className="india-aside-lead">Choose another service for businesses in {page.cityName}.</p>
                <ul>
                  {cityServices.map((item) => {
                    const slug = item.serviceSlug || "";
                    const label = SERVICE_LABELS[slug] || item.serviceName || item.h1;
                    const blurb = SERVICE_BLURBS[slug] || "";
                    const current = item.url === page.url;
                    return (
                      <li key={item.url} className={current ? "is-current" : undefined}>
                        {current ? (
                          <span aria-current="page">
                            <strong>{label}</strong>
                            {blurb ? <em>{blurb}</em> : null}
                          </span>
                        ) : (
                          <Link href={publicHref(item.url)}>
                            <strong>{label}</strong>
                            {blurb ? <em>{blurb}</em> : null}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <Link className="india-aside-all" href={publicHref(cityHomeUrl(page))}>
                  All services in {page.cityName}
                </Link>
                <Link className="btn btn-primary" href="/enquiry">
                  Discuss this project
                </Link>
              </aside>
            </div>
          ) : (
            prose
          )}

          {branch ? (
            <div className="svc-block">
              <h2>{branch.name}</h2>
              <p>{branch.address}</p>
              {branch.phone ? <p>{branch.phone}</p> : null}
              {branch.email ? <p>{branch.email}</p> : null}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
