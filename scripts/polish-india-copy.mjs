import fs from "node:fs";
import path from "node:path";

const root = path.resolve("content/location-pages");

const HEADINGS = {
  "website-development": {
    included: "What a website project includes",
    building: "Writing for local customers",
    work: "How a website project is run",
  },
  "ecommerce-development": {
    included: "What the online store includes",
    building: "Checkout, tax and local buyers",
    work: "How the store is built and launched",
  },
  "mobile-app-development": {
    included: "What the first app release includes",
    building: "Designing for the people who will use the app",
    work: "How the app is designed, built and released",
  },
  "web-application-development": {
    included: "What the web application includes",
    building: "Screens, roles and day-to-day use",
    work: "How the application is specified and delivered",
  },
  "custom-software-development": {
    included: "What a custom software project includes",
    building: "Fitting the software to the operation",
    work: "How the software is scoped and rolled out",
  },
  "crm-erp-development": {
    included: "What the CRM or ERP includes",
    building: "Sales, stock and accounts in one place",
    work: "How the system is introduced to the team",
  },
  "ui-ux-design": {
    included: "What the design engagement includes",
    building: "Designing for local users",
    work: "How research and screens are reviewed",
  },
  "branding-logo-design": {
    included: "What the identity project includes",
    building: "Making the brand usable in daily work",
    work: "How the identity is designed and handed over",
  },
  "digital-marketing": {
    included: "What the campaign work includes",
    building: "Reaching the customers who already search and buy",
    work: "How campaigns are planned and reviewed",
  },
  seo: {
    included: "What the SEO work includes",
    building: "Competing for the searches that matter locally",
    work: "How the SEO plan is carried out",
  },
};

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith(".md")) files.push(full);
  }
  return files;
}

function cityFrom(raw) {
  const match = raw.match(/^city:\s*["']?(.+?)["']?\s*$/m);
  return match ? match[1].trim() : "";
}

let changed = 0;
for (const file of walk(root)) {
  const raw = fs.readFileSync(file, "utf8");
  let next = raw;
  const city = cityFrom(raw);
  const slug = path.basename(file, ".md");
  const headings = HEADINGS[slug];

  next = next.replace(
    /Intellisoft runs projects for ([^:\n]+?) clients the same way it runs them at its Hyderabad head office: one point of contact, a shared tracker, working demos at every stage and support after launch\./g,
    "Projects for $1 clients use one point of contact, a shared tracker, working demos at every stage and support after launch."
  );
  next = next.replace(
    /The address and directions are shown on this page\. You can meet us at our office, or we can come to yours for workshops and project reviews\./g,
    "Meetings can be arranged in Hyderabad when a project needs them, and we can also come to your office for workshops and project reviews."
  );

  if (headings) {
    next = next.replace(/^## What's included$/m, `## ${headings.included}`);
    if (city) next = next.replace(new RegExp(`^## Building for customers in ${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"), `## ${headings.building}`);
    next = next.replace(/^## How we work$/m, `## ${headings.work}`);
  }

  if (next !== raw) {
    fs.writeFileSync(file, next);
    changed += 1;
  }
}

const hub = path.join(root, "india", "index.md");
let hubRaw = fs.readFileSync(hub, "utf8");
hubRaw = hubRaw.replace(
  "This section of our website is organised by place. Choose your state, then your city, to see how we work with businesses there, the industries we commonly support in that region, and the services available locally.",
  "The directory below lists every state and union territory, with the cities covered in each one. Open a state to see its places and services, or open a city and then the service page written for that city."
);
hubRaw = hubRaw.replace(
  "## Find your state\n\nSelect your state or union territory below to see the cities we serve.",
  ""
);
fs.writeFileSync(hub, hubRaw.replace(/\n{3,}/g, "\n\n"));

console.log(`Polished ${changed} pages and updated the India hub.`);
