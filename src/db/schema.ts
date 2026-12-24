import {
  pgTable,
  pgEnum,
  serial,
  bigserial,
  integer,
  bigint,
  varchar,
  text,
  boolean,
  smallint,
  timestamp,
  jsonb,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

export const inquiryTypeEnum = pgEnum("inquiry_type", ["contact", "quote", "campaign"]);
export const inquiryStatusEnum = pgEnum("inquiry_status", ["new", "in_progress", "closed"]);
export const blogStatusEnum = pgEnum("blog_status", ["draft", "published"]);
export const indiaPageStatusEnum = pgEnum("india_page_status", ["draft", "in_review", "published"]);

export const workspaceUsers = pgTable("workspace_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: varchar("role", { length: 40 }).notNull().default("sales"),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceSessionsMeta = pgTable(
  "workspace_sessions_meta",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    email: varchar("email", { length: 190 }).notNull(),
    ipAddress: varchar("ip_address", { length: 45 }).notNull(),
    userAgent: varchar("user_agent", { length: 255 }),
    success: boolean("success").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_ws_sessions_email_created").on(t.email, t.createdAt)]
);

export const workspaceInquiries = pgTable(
  "workspace_inquiries",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    inquiryType: inquiryTypeEnum("inquiry_type").notNull(),
    status: inquiryStatusEnum("status").notNull().default("new"),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    email: varchar("email", { length: 190 }).notNull(),
    phone: varchar("phone", { length: 60 }),
    company: varchar("company", { length: 160 }),
    serviceInterest: varchar("service_interest", { length: 160 }),
    budgetRange: varchar("budget_range", { length: 80 }),
    message: text("message").notNull(),
    marketingConsent: boolean("marketing_consent"),
    sourcePage: varchar("source_page", { length: 255 }),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_ws_inquiries_type_status").on(t.inquiryType, t.status),
    index("idx_ws_inquiries_created").on(t.createdAt),
    index("idx_ws_inquiries_email").on(t.email),
  ]
);

export const workspaceInquiryNotes = pgTable("workspace_inquiry_notes", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  inquiryId: bigint("inquiry_id", { mode: "number" })
    .notNull()
    .references(() => workspaceInquiries.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => workspaceUsers.id, { onDelete: "set null" }),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceContentDocuments = pgTable("workspace_content_documents", {
  id: serial("id").primaryKey(),
  moduleKey: varchar("module_key", { length: 64 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedBy: integer("updated_by").references(() => workspaceUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceMediaAssets = pgTable("workspace_media_assets", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  storedName: varchar("stored_name", { length: 255 }).notNull(),
  relativePath: varchar("relative_path", { length: 500 }).notNull(),
  mimeType: varchar("mime_type", { length: 120 }).notNull(),
  byteSize: integer("byte_size").notNull().default(0),
  uploadedBy: integer("uploaded_by").references(() => workspaceUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceSettings = pgTable("workspace_settings", {
  settingKey: varchar("setting_key", { length: 120 }).primaryKey(),
  settingValue: text("setting_value"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceBlogCategories = pgTable("workspace_blog_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 140 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceBlogPosts = pgTable(
  "workspace_blog_posts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    excerpt: text("excerpt"),
    bodyHtml: text("body_html").notNull(),
    readingTimeMin: smallint("reading_time_min").notNull().default(1),
    viewCount: integer("view_count").notNull().default(0),
    status: blogStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    coverMediaId: bigint("cover_media_id", { mode: "number" }).references(
      () => workspaceMediaAssets.id,
      { onDelete: "set null" }
    ),
    coverPath: varchar("cover_path", { length: 500 }),
    seoTitle: varchar("seo_title", { length: 255 }),
    seoDescription: varchar("seo_description", { length: 320 }),
    categoryId: integer("category_id").references(() => workspaceBlogCategories.id, {
      onDelete: "set null",
    }),
    authorId: integer("author_id").references(() => workspaceUsers.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_ws_blog_posts_status_pub").on(t.status, t.publishedAt),
    index("idx_ws_blog_posts_featured").on(t.isFeatured, t.status, t.publishedAt),
    index("idx_ws_blog_posts_category").on(t.categoryId),
  ]
);

export const workspaceBlogTags = pgTable("workspace_blog_tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workspaceBlogPostTags = pgTable(
  "workspace_blog_post_tags",
  {
    postId: bigint("post_id", { mode: "number" })
      .notNull()
      .references(() => workspaceBlogPosts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => workspaceBlogTags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })]
);

export const workspaceBlogRevisions = pgTable(
  "workspace_blog_revisions",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    postId: bigint("post_id", { mode: "number" })
      .notNull()
      .references(() => workspaceBlogPosts.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    bodyHtml: text("body_html").notNull(),
    snapshotJson: text("snapshot_json").notNull(),
    createdBy: integer("created_by").references(() => workspaceUsers.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_ws_blog_revisions_post").on(t.postId, t.createdAt)]
);

export const indiaStates = pgTable("india_states", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  url: varchar("url", { length: 255 }).notNull().unique(),
  region: varchar("region", { length: 80 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const indiaCities = pgTable(
  "india_cities",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    stateSlug: varchar("state_slug", { length: 120 }).notNull(),
    stateName: varchar("state_name", { length: 160 }).notNull(),
    url: varchar("url", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_india_cities_state").on(t.stateSlug)]
);

export const indiaServices = pgTable("india_services", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  nationalUrl: varchar("national_url", { length: 255 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const indiaCityServices = pgTable(
  "india_city_services",
  {
    id: serial("id").primaryKey(),
    citySlug: varchar("city_slug", { length: 120 }).notNull(),
    stateSlug: varchar("state_slug", { length: 120 }).notNull(),
    serviceSlug: varchar("service_slug", { length: 120 }).notNull(),
    url: varchar("url", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_india_city_services_city").on(t.stateSlug, t.citySlug),
    index("idx_india_city_services_service").on(t.serviceSlug),
  ]
);

export const indiaBranches = pgTable("india_branches", {
  id: serial("id").primaryKey(),
  citySlug: varchar("city_slug", { length: 120 }).notNull(),
  cityName: varchar("city_name", { length: 160 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  address: text("address").notNull(),
  phone: varchar("phone", { length: 60 }),
  email: varchar("email", { length: 190 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const indiaCaseStudies = pgTable("india_case_studies", {
  id: serial("id").primaryKey(),
  citySlug: varchar("city_slug", { length: 120 }),
  title: varchar("title", { length: 255 }).notNull(),
  summary: text("summary").notNull(),
  url: varchar("url", { length: 255 }),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const indiaPages = pgTable(
  "india_pages",
  {
    id: serial("id").primaryKey(),
    url: varchar("url", { length: 255 }).notNull().unique(),
    pageType: varchar("page_type", { length: 40 }).notNull(),
    status: indiaPageStatusEnum("status").notNull().default("draft"),
    wave: smallint("wave"),
    rollout: varchar("rollout", { length: 160 }),
    stateName: varchar("state_name", { length: 160 }),
    stateSlug: varchar("state_slug", { length: 120 }),
    cityName: varchar("city_name", { length: 160 }),
    citySlug: varchar("city_slug", { length: 120 }),
    serviceName: varchar("service_name", { length: 160 }),
    serviceSlug: varchar("service_slug", { length: 120 }),
    metaTitle: varchar("meta_title", { length: 255 }).notNull(),
    metaDescription: varchar("meta_description", { length: 320 }).notNull(),
    h1: varchar("h1", { length: 255 }).notNull(),
    ogImage: varchar("og_image", { length: 500 }),
    cardImage: varchar("card_image", { length: 500 }),
    imageAlt: varchar("image_alt", { length: 255 }),
    bodyMarkdown: text("body_markdown").notNull(),
    faqs: jsonb("faqs").$type<{ q: string; a: string }[]>().notNull().default([]),
    breadcrumbs: jsonb("breadcrumbs").$type<{ name: string; url: string }[]>().notNull().default([]),
    relatedLinks: jsonb("related_links").$type<{ text: string; url: string }[]>().notNull().default([]),
    serviceLinks: jsonb("service_links").$type<{ text: string; url: string }[]>().notNull().default([]),
    nearbyCities: jsonb("nearby_cities").$type<string[]>().notNull().default([]),
    areasServed: jsonb("areas_served").$type<string[]>().notNull().default([]),
    alsoKnownAs: jsonb("also_known_as").$type<string[]>().notNull().default([]),
    listStates: boolean("list_states").notNull().default(false),
    listCities: boolean("list_cities").notNull().default(false),
    branchFlag: varchar("branch_flag", { length: 80 }),
    caseStudy: jsonb("case_study").$type<Record<string, unknown> | null>(),
    frontMatter: jsonb("front_matter").$type<Record<string, unknown>>().notNull().default({}),
    contentFile: varchar("content_file", { length: 500 }),
    lastUpdated: varchar("last_updated", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_india_pages_status").on(t.status),
    index("idx_india_pages_type").on(t.pageType, t.status),
    index("idx_india_pages_city").on(t.stateSlug, t.citySlug),
    index("idx_india_pages_service").on(t.serviceSlug, t.status),
  ]
);
