import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "content", "location-pages");
const priorityOnly = process.argv.includes("--priority");
const PRIORITY = new Set([
  "delhi",
  "mumbai",
  "bengaluru",
  "hyderabad",
  "chennai",
  "kolkata",
  "pune",
  "ahmedabad",
  "jaipur",
  "lucknow",
  "surat",
  "indore",
  "kochi",
  "coimbatore",
  "nagpur",
  "visakhapatnam",
]);

const CITY_OPENINGS = {
  delhi:
    "Delhi businesses, from wholesale traders in Chandni Chowk and Sadar Bazaar to offices in Connaught Place and factories in Okhla, need an IT company that understands how local customers enquire. Intellisoft works with companies in Delhi on websites, apps, software and marketing planned around that demand.",
  mumbai:
    "Mumbai companies in finance, media, jewellery and wholesale trade need an IT company that can match the pace of the city's buyers. Intellisoft works with businesses in Mumbai on websites, software and campaigns, from firms around Bandra Kurla Complex to traders near Zaveri Bazaar.",
  bengaluru:
    "Bengaluru's IT companies, manufacturers and hospitals need an IT company that can build for both product teams and local customers. Intellisoft works with businesses in Bengaluru on websites, software and search, including teams around Whitefield, Electronic City and Peenya.",
  hyderabad:
    "Intellisoft is an IT company with its head office in Hyderabad. We help businesses across HITEC City, the old city and the wider twin cities with websites, apps, software and marketing, and meetings can be arranged in Hyderabad when a project needs them.",
  chennai:
    "Chennai businesses in automobile manufacturing, IT along OMR, ports and hospitals need an IT company that can serve both industrial buyers and local customers. Intellisoft works with companies in Chennai on websites, software and marketing planned around those markets.",
  kolkata:
    "Kolkata traders, tea companies and engineering firms need an IT company that understands eastern India's commercial centre. Intellisoft works with businesses in Kolkata, including teams around Salt Lake Sector V, on websites, software and campaigns that bring in enquiries.",
  pune:
    "Pune's automobile makers, IT parks and colleges need an IT company that can work across Chakan, Hinjewadi and the city's education market. Intellisoft works with businesses in Pune on websites, apps, software and search for local and national customers.",
  ahmedabad:
    "Ahmedabad manufacturers, textile traders and pharma businesses need an IT company that fits a city built on trade and enterprise. Intellisoft works with companies in Ahmedabad, from Naroda and Vatva to SG Highway, on websites, software and marketing.",
  jaipur:
    "Jaipur jewellers, handicraft exporters and hotels need an IT company that can present craft, tourism and local services clearly online. Intellisoft works with businesses in Jaipur on websites, stores and campaigns for buyers in the city and abroad.",
  lucknow:
    "Lucknow institutions, chikankari businesses, coaching centres and healthcare providers need an IT company that understands Uttar Pradesh's capital. Intellisoft works with businesses in Lucknow on websites, software and marketing for local customers and institutional buyers.",
  surat:
    "Surat's diamond units, textile traders and manufacturers need an IT company that can support businesses selling across India and abroad. Intellisoft works with companies in Surat on websites, software and campaigns built around wholesale and export buyers.",
  indore:
    "Indore traders, pharma suppliers and auto-component makers at Pithampur need an IT company that can help a growing commercial city win enquiries. Intellisoft works with businesses in Indore on websites, software and marketing for local and regional customers.",
  kochi:
    "Kochi port businesses, spice traders, Infopark companies and firms connected to the Gulf need an IT company that can serve customers in Kerala and abroad. Intellisoft works with businesses in Kochi on websites, software and marketing planned around those buyers.",
  coimbatore:
    "Coimbatore's textile, pump, motor and engineering businesses need an IT company that understands South India's manufacturing centre. Intellisoft works with companies in Coimbatore, along with its hospitals and colleges, on websites, software and industrial marketing.",
  nagpur:
    "Nagpur logistics firms, orange and agri traders, and manufacturers around MIHAN need an IT company that can support a city at the centre of India. Intellisoft works with businesses in Nagpur on websites, software and campaigns for regional buyers.",
  visakhapatnam:
    "Visakhapatnam port, steel, pharma and tourism businesses need an IT company that can serve both industrial buyers and visitors. Intellisoft works with companies in Visakhapatnam, including teams around the port and Rushikonda, on websites, software and marketing.",
};

const SERVICE_LABEL = {
  "website-development": "Website development",
  "ecommerce-development": "E-commerce development",
  "mobile-app-development": "Mobile app development",
  "web-application-development": "Web application development",
  "custom-software-development": "Custom software development",
  "crm-erp-development": "CRM and ERP development",
  "ui-ux-design": "UI/UX design",
  "branding-logo-design": "Branding and logo design",
  "digital-marketing": "Digital marketing",
  seo: "SEO",
};

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, acc);
    else if (name.endsWith(".md")) acc.push(full);
  }
  return acc;
}

function field(raw, key) {
  const match = raw.match(new RegExp(`^${key}:\\s*"?([^"\\n]+)"?\\s*$`, "m"));
  return match ? match[1].trim() : "";
}

function yamlQuote(value) {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function citySlugFrom(raw, city) {
  const parts = field(raw, "url").split("/").filter(Boolean);
  const serviceSlug = field(raw, "service_slug");
  if (serviceSlug && parts[parts.length - 1] === serviceSlug) return parts[parts.length - 2] || "";
  return parts[parts.length - 1] || city.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function localDetails(body) {
  const details = [];
  for (const rawLine of body.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    if (!line.startsWith("- **")) continue;
    const boldEnd = line.indexOf("**", 4);
    if (boldEnd < 0) continue;
    const label = line.slice(4, boldEnd).replace(/[:.]$/, "").trim();
    let rest = line.slice(boldEnd + 2).trim().replace(/^[:.]\s*/, "").trim();
    if (/^For\s+/i.test(rest)) rest = rest.replace(/^For\s+/i, "").trim();
    const cut = rest.search(/,\s+(?:we |businesses here|the most useful|the priority|the next step|it works|it often|many pair|businesses here)|\.\s+Typical|\./i);
    let detail = (cut >= 0 ? rest.slice(0, cut) : rest).replace(/\s+/g, " ").trim().replace(/[.,;:]$/, "");
    if (!detail || /^(in|need|usually|for)\b/i.test(detail) || detail.length > 110) detail = label;
    if (detail.length > 120) detail = detail.slice(0, 120).replace(/\s+\S*$/, "");
    if (detail && !details.includes(detail)) details.push(detail);
    if (details.length === 2) break;
  }
  return details;
}

function midSentence(text) {
  if (!text) return text;
  if (/^[A-Z0-9]{2,}\b/.test(text)) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function joinDetails(details, city) {
  const spoken = details.map(midSentence);
  if (spoken.length >= 2) return `${spoken[0]}, and ${spoken[1]}`;
  if (spoken.length === 1) return spoken[0];
  return `businesses across ${city}`;
}

function cityOpening(city, state, details) {
  const place = state && state !== city ? `${city}, ${state}` : city;
  return `Businesses in ${place} include ${joinDetails(details, city)}. Intellisoft is an IT company for companies in ${city}, building websites, software and marketing around how those local customers enquire and buy.`;
}

function serviceOpening(city, state, serviceSlug, details) {
  const label = SERVICE_LABEL[serviceSlug] || "This service";
  const place = state && state !== city ? `${city}, ${state}` : city;
  const who = joinDetails(details, city);
  const openings = {
    "website-development": `Website development in ${city} has to speak to local buyers such as ${who}. Intellisoft builds websites for businesses in ${place} that explain the offer, load quickly on a phone and make it easy to call or send a WhatsApp enquiry.`,
    "ecommerce-development": `An online store for ${city} is useful when local sellers, including ${who}, need orders beyond a walk-in counter. Intellisoft builds e-commerce sites for businesses in ${place} with payments, GST invoices and shipping set up for Indian buyers.`,
    "mobile-app-development": `Mobile app development in ${city} is usually requested when teams such as ${who} need customers or staff to complete a task on a phone. Intellisoft builds Android and iOS apps for businesses in ${place}, with a written scope before development starts.`,
    "web-application-development": `Web application development in ${city} helps teams such as ${who} run portals, dashboards and customer logins in the browser. Intellisoft plans those applications for businesses in ${place} around the way local users actually work.`,
    "custom-software-development": `Custom software development in ${city} is for businesses, including ${who}, whose process no longer fits a spreadsheet or a generic tool. Intellisoft builds software for teams in ${place} around the steps they already follow.`,
    "crm-erp-development": `CRM and ERP development in ${city} brings leads, stock, sales and accounts into one system for businesses such as ${who}. Intellisoft scopes that system for companies in ${place} before any build starts.`,
    "ui-ux-design": `UI/UX design in ${city} matters when customers and staff, including people working with ${who}, need screens they can use without confusion. Intellisoft designs those flows for businesses in ${place} and checks them on a phone first.`,
    "branding-logo-design": `Branding and logo design in ${city} helps businesses such as ${who} look consistent on a signboard, a website and a quotation. Intellisoft creates names, logos and identity systems for companies in ${place}.`,
    "digital-marketing": `Digital marketing in ${city} works when campaigns reach the buyers already active there, including ${who}. Intellisoft plans Google, Meta and LinkedIn campaigns for businesses in ${place} and measures them by qualified enquiries.`,
    seo: `SEO in ${city} starts with the searches local customers use when they look for businesses such as ${who}. Intellisoft improves technical setup, pages and local relevance for companies in ${place}, and reports what changed.`,
  };
  return openings[serviceSlug] || `${label} in ${city} is planned around local buyers such as ${who}. Intellisoft delivers that work for businesses in ${place} with a written scope and staged demos.`;
}

function faqAnswer(city, serviceSlug, details) {
  const named = SERVICE_LABEL[serviceSlug] || "technology work";
  const label = /^(SEO|CRM|UI\/)/.test(named) ? named : named.charAt(0).toLowerCase() + named.slice(1);
  const who = midSentence(details[0] || `businesses in ${city}`);
  const office =
    city === "Hyderabad"
      ? " Intellisoft's head office is in Hyderabad, so meetings can be arranged there when a project needs them."
      : "";
  return `For ${label} in ${city}, Intellisoft starts with the buyers already active in the city, including ${who}. Scope, timeline and approvals are agreed in writing before work starts.${office}`;
}

function sharedOpening(first) {
  return (
    /often the first place/i.test(first) ||
    /same team, process and standards/i.test(first) ||
    /technology company that helps businesses in/i.test(first) ||
    /companies working in/i.test(first) ||
    /working mix of/i.test(first) ||
    /much of the commercial work sits/i.test(first) ||
    /often sell to/i.test(first) ||
    /most useful when it fits the buyers/i.test(first) ||
    /usually ask for/i.test(first) ||
    /has to match local buying habits/i.test(first) ||
    /to reach customers and run the work/i.test(first) ||
    /is most useful when it fits/i.test(first) ||
    /has to speak to local buyers/i.test(first) ||
    /is useful when local sellers/i.test(first) ||
    /is usually requested when teams/i.test(first) ||
    /helps teams such as/i.test(first) ||
    /is for businesses, including/i.test(first) ||
    /brings leads, stock, sales and accounts/i.test(first) ||
    /matters when customers and staff/i.test(first) ||
    /helps businesses such as/i.test(first) ||
    /works when campaigns reach/i.test(first) ||
    /starts with the searches local customers/i.test(first)
  );
}

function replaceFirstParagraph(body, next) {
  const trimmed = body.replace(/^\s+/, "");
  const split = trimmed.split(/\n\s*\n/);
  split[0] = next;
  return `\n${split.join("\n\n")}\n`;
}

function replaceSharedFaqs(front, answer) {
  const quoted = yamlQuote(answer);
  return front.replace(
    /^(\s*a:\s*)(?:"[^"\n]*(?:practical results for new and growing businesses|new and growing businesses across India|starts with what local buyers need|starts with the buyers already active|Because one partner can look after)[^"\n]*"|[^\n]*(?:practical results for new and growing businesses|new and growing businesses across India|starts with what local buyers need|starts with the buyers already active|Because one partner can look after)[^\n]*)$/gm,
    `$1${quoted}`
  );
}

let changed = 0;
let missingDetails = 0;
for (const file of walk(root)) {
  const raw = fs.readFileSync(file, "utf8");
  const pageType = field(raw, "page_type");
  if (pageType !== "city" && pageType !== "city_service") continue;
  const city = field(raw, "city");
  const state = field(raw, "state");
  const citySlug = citySlugFrom(raw, city);
  if (priorityOnly && !PRIORITY.has(citySlug)) continue;

  const serviceSlug = field(raw, "service_slug");
  const parts = raw.split(/^---\s*$/m);
  if (parts.length < 3) continue;
  let front = parts[1];
  let body = parts.slice(2).join("---");
  const details = localDetails(body);
  if (details.length < 1) missingDetails += 1;

  if (pageType === "city") {
    front = front.replace(/^h1:\s*.+$/m, `h1: ${yamlQuote(`IT company in ${city}`)}`);
    const title = field(raw, "meta_title");
    if (!/IT company in /i.test(title)) {
      const nextTitle = `IT Company in ${city} | Intellisoft`;
      if (nextTitle.length <= 60) front = front.replace(/^meta_title:\s*.+$/m, `meta_title: ${yamlQuote(nextTitle)}`);
    }
    const first = body.trim().split(/\n\s*\n/)[0] || "";
    const hand = CITY_OPENINGS[citySlug];
    if (hand) {
      body = replaceFirstParagraph(body, hand);
    } else if (sharedOpening(first)) {
      body = replaceFirstParagraph(body, cityOpening(city, state, details));
    }
  } else {
    const keyword = field(raw, "primary_keyword");
    if (keyword) {
      const h1 = keyword.charAt(0).toUpperCase() + keyword.slice(1);
      front = front.replace(/^h1:\s*.+$/m, `h1: ${yamlQuote(h1)}`);
    }
    const first = body.trim().split(/\n\s*\n/)[0] || "";
    if (sharedOpening(first)) {
      body = replaceFirstParagraph(body, serviceOpening(city, state, serviceSlug, details));
    }
  }

  const who = midSentence(details[0] || "local businesses");
  body = body.replace(
    /A [^.]+ business can start with one service and add others later\.[^\n]*/g,
    `A business in ${city}, including ${who}, can start with one service and add another later with the same team.`
  );
  body = body.replace(
    /A business in [^.]+, including [^.]+, can start with one service and add another later with the same team\./g,
    `A business in ${city}, including ${who}, can start with one service and add another later with the same team.`
  );
  body = body.replace(
    /Many [^.]+ clients start with one service and add more as they grow\. Intellisoft is set up for that, so your [^.]+ partners\./g,
    `A business in ${city}, including ${who}, can start with one service and add another later with the same team.`
  );
  body = body.replace(
    /Intellisoft works with newly registered and growing businesses across India, and [^.]+ everywhere else\./g,
    `Projects for ${city} businesses follow a written scope, staged demos and handover, whether the work starts with a website or with software.`
  );
  body = body.replace(
    /Projects for [^.]+ businesses follow a written scope, staged demos and handover, whether the work starts with a website or with software\./g,
    `Projects for ${city} businesses follow a written scope, staged demos and handover, whether the work starts with a website or with software.`
  );

  front = replaceSharedFaqs(front, faqAnswer(city, serviceSlug, details));
  front = front.replace(/^last_updated:.*$/m, "last_updated: '2026-12-19'");

  const next = `---${front}---${body.startsWith("\n") ? body : `\n${body}`}`;
  if (next !== raw) {
    fs.writeFileSync(file, next);
    changed += 1;
  }
}

console.log(
  `Updated ${changed} India pages${priorityOnly ? " in the priority city set" : ""}. Pages missing local details: ${missingDetails}.`
);
