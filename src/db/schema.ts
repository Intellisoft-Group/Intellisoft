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

export const workspaceUsers = pgTable("workspace_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 190 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: varchar("role", { length: 40 }).notNull().default("sales"),
  isActive: boolean("is_active").notNull().default(true),
  profileSlug: varchar("profile_slug", { length: 140 }).unique(),
  profilePhoto: varchar("profile_photo", { length: 500 }),
  profileTitle: varchar("profile_title", { length: 120 }),
  profileBio: varchar("profile_bio", { length: 400 }),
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
    coverAlt: varchar("cover_alt", { length: 255 }),
    faqs: jsonb("faqs").$type<{ question: string; answer: string }[]>().notNull().default([]),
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
