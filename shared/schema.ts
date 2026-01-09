import { z } from "zod";
import { pgTable, varchar, text, integer, numeric, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";

// ===== DATABASE TABLES =====

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  profilePhoto: text("profile_photo"),
  role: text("role").notNull(), // "customer" | "technician" | "admin"
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const technicianProfiles = pgTable("technician_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  category: text("category").notNull(),
  skills: text("skills").array(),
  experience: integer("experience"),
  bio: text("bio"),
  priceMin: numeric("price_min"),
  priceMax: numeric("price_max"),
  priceUnit: text("price_unit"), // "hour" | "project" | "day"
  town: text("town"),
  district: text("district"),
  certificates: text("certificates").array(),
  portfolioImages: text("portfolio_images").array(),
  verificationStatus: text("verification_status").default("pending"), // "pending" | "approved" | "rejected"
  verificationIdPhoto: text("verification_id_photo"),
  isPremium: boolean("is_premium").default(false),
  isFeatured: boolean("is_featured").default(false),
  totalRating: numeric("total_rating").default("0"),
  reviewCount: integer("review_count").default(0),
  completedJobs: integer("completed_jobs").default(0),
  profileViews: integer("profile_views").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profileViews = pgTable("profile_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  technicianId: varchar("technician_id").notNull().references(() => users.id),
  viewerId: varchar("viewer_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  budgetMin: numeric("budget_min"),
  budgetMax: numeric("budget_max"),
  town: text("town"),
  district: text("district"),
  status: text("status").default("open"), // "open" | "in_progress" | "completed" | "cancelled"
  applicationCount: integer("application_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const jobApplications = pgTable("job_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  technicianId: varchar("technician_id").notNull().references(() => users.id),
  coverLetter: text("cover_letter"),
  proposedPrice: numeric("proposed_price"),
  status: text("status").default("pending"), // "pending" | "accepted" | "rejected" | "withdrawn"
  createdAt: timestamp("created_at").defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  technicianId: varchar("technician_id").notNull().references(() => users.id),
  customerId: varchar("customer_id").notNull().references(() => users.id),
  jobId: varchar("job_id").references(() => jobs.id),
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  reply: text("reply"),
  images: text("images").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  receiverId: varchar("receiver_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// ===== DERIVED TYPES =====

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type TechnicianProfile = typeof technicianProfiles.$inferSelect;
export type InsertTechnicianProfile = typeof technicianProfiles.$inferInsert;

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

export type JobApplication = typeof jobApplications.$inferSelect;
export type InsertJobApplication = typeof jobApplications.$inferInsert;

export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = typeof messages.$inferInsert;

// Composite types
export type TechnicianWithProfile = User & {
  technicianProfile: TechnicianProfile | null;
};

export type JobWithCustomer = Job & {
  customer: User;
};

export type ReviewWithUsers = Review & {
  technician: User;
  customer: User;
};

export type JobApplicationWithDetails = JobApplication & {
  job: Job;
  technician: User & { technicianProfile: TechnicianProfile | null };
};

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  entityId: varchar("entity_id"),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  technicianId: varchar("technician_id").notNull().references(() => users.id),
  customerId: varchar("customer_id").notNull().references(() => users.id),
  amount: numeric("amount").notNull(),
  status: text("status").default("unpaid"), // "unpaid" | "paid"
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

export const insertInvoiceSchema = z.object({
  jobId: z.string(),
  technicianId: z.string(),
  customerId: z.string(),
  amount: z.number(),
  description: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  role: z.enum(["customer", "technician"]),
});

export const insertJobSchema = z.object({
  customerId: z.string(),
  title: z.string().min(2),
  description: z.string().min(5),
  category: z.string(),
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
  town: z.string().optional(),
  district: z.string().optional(),
});

export const insertJobApplicationSchema = z.object({
  jobId: z.string(),
  technicianId: z.string(),
  coverLetter: z.string().optional(),
  proposedPrice: z.number().optional(),
});

export const insertReviewSchema = z.object({
  technicianId: z.string(),
  customerId: z.string(),
  jobId: z.string().optional(),
  rating: z.number().min(1).max(5),
  comment: z.string().optional(),
});

export const insertTechnicianProfileSchema = z.object({
  userId: z.string(),
  category: z.string(),
  skills: z.array(z.string()).default([]),
  experience: z.number().optional(),
  bio: z.string().optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  priceUnit: z.string().optional(),
  town: z.string().optional(),
  district: z.string().optional(),
  certificates: z.array(z.string()).default([]),
});

export const updateTechnicianProfileSchema = insertTechnicianProfileSchema.omit({ userId: true }).partial();
