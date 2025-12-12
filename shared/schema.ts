import { sql, relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/* ---------------- ENUMS ---------------- */
export const userRoles = ["customer", "technician", "admin"] as const;
export type UserRole = (typeof userRoles)[number];

export const verificationStatuses = [
  "pending",
  "approved",
  "rejected",
] as const;
export type VerificationStatus = (typeof verificationStatuses)[number];

export const jobStatuses = [
  "open",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type JobStatus = (typeof jobStatuses)[number];

export const applicationStatuses = ["pending", "accepted", "rejected"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

export const technicianCategories = [
  "plumber",
  "electrician",
  "mason",
  "carpenter",
  "mechanic",
  "tutor",
  "chef",
  "driver",
  "painter",
  "cleaner",
  "gardener",
  "welder",
  "tailor",
  "hairdresser",
  "photographer",
  "other",
] as const;
export type TechnicianCategory = (typeof technicianCategories)[number];

/* ---------------- TABLES ---------------- */
export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  profilePhoto: text("profile_photo"),
  role: text("role").notNull().default("customer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const technicianProfiles = pgTable("technician_profiles", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  skills: text("skills")
    .array()
    .notNull()
    .default(sql`ARRAY[]::text[]`),
  experience: integer("experience").notNull().default(0),
  bio: text("bio"),
  priceMin: decimal("price_min", { precision: 10, scale: 2 }),
  priceMax: decimal("price_max", { precision: 10, scale: 2 }),
  priceUnit: text("price_unit").default("per_hour"),
  town: text("town"),
  district: text("district"),
  portfolioImages: text("portfolio_images")
    .array()
    .default(sql`ARRAY[]::text[]`),
  verificationStatus: text("verification_status").notNull().default("pending"),
  verificationIdPhoto: text("verification_id_photo"),
  isPremium: boolean("is_premium").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  totalRating: decimal("total_rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  completedJobs: integer("completed_jobs").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  budgetMin: decimal("budget_min", { precision: 10, scale: 2 }),
  budgetMax: decimal("budget_max", { precision: 10, scale: 2 }),
  town: text("town"),
  district: text("district"),
  status: text("status").notNull().default("open"),
  applicationCount: integer("application_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobApplications = pgTable("job_applications", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  jobId: varchar("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  technicianId: varchar("technician_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  coverLetter: text("cover_letter"),
  proposedPrice: decimal("proposed_price", { precision: 10, scale: 2 }),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  technicianId: varchar("technician_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  customerId: varchar("customer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  jobId: varchar("job_id").references(() => jobs.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  images: text("images")
    .array()
    .default(sql`ARRAY[]::text[]`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  receiverId: varchar("receiver_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ---------------- INSERT SCHEMAS ---------------- */
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});
export const insertTechnicianProfileSchema = createInsertSchema(
  technicianProfiles,
).omit({
  id: true,
  createdAt: true,
  totalRating: true,
  reviewCount: true,
  completedJobs: true,
});

/* ---------------- UPDATE PROFILE SCHEMA ---------------- */
export const updateProfileSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().optional(),
  town: z.string().optional(),
  district: z.string().optional(),
  bio: z.string().optional(),
  skills: z.array(z.string()).optional(),
  experience: z.number().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/* ---------------- AUTH SCHEMAS ---------------- */
export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  role: z.enum(["customer", "technician"]),
});
