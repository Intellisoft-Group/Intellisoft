/** Modules staff edit in the workspace CMS. */
export const CONTENT_MODULES = {
  projects: "Projects",
  industries: "Industries",
  careers: "Careers",
  testimonials: "Testimonials",
  leadership: "Leadership",
  team: "Team",
} as const;

/** JSON still loaded at runtime (nav, sitemap, etc.) but not edited in workspace UI. */
export const CODE_ONLY_MODULES = {
  site: "Site Settings",
  services: "Services",
  "services-seo": "Services SEO Catalog",
} as const;

export const DATA_MODULES = {
  ...CODE_ONLY_MODULES,
  ...CONTENT_MODULES,
} as const;

export type ContentModuleKey = keyof typeof CONTENT_MODULES;
export type DataModuleKey = keyof typeof DATA_MODULES;
