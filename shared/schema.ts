import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User roles enum
export const userRoles = ["customer", "technician", "admin"] as const;
export type UserRole = typeof userRoles[number];

// Verification status enum
export const verificationStatuses = ["pending", "approved", "rejected"] as const;
export type VerificationStatus = typeof verificationStatuses[number];

// Job status enum
export const jobStatuses = ["open", "in_progress", "completed", "cancelled"] as const;
export type JobStatus = typeof jobStatuses[number];

// Application status enum
export const applicationStatuses = ["pending", "accepted", "rejected"] as const;
export type ApplicationStatus = typeof applicationStatuses[number];

// Categories for technicians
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
  "other"
] as const;
export type TechnicianCategory = typeof technicianCategories[number];

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  profilePhoto: text("profile_photo"),
  role: text("role").notNull().default("customer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Technician profiles table
export const technicianProfiles = pgTable("technician_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  skills: text("skills").array().notNull().default(sql`ARRAY[]::text[]`),
  experience: integer("experience").notNull().default(0),
  bio: text("bio"),
  priceMin: decimal("price_min", { precision: 10, scale: 2 }),
  priceMax: decimal("price_max", { precision: 10, scale: 2 }),
  priceUnit: text("price_unit").default("per_hour"),
  town: text("town"),
  district: text("district"),
  portfolioImages: text("portfolio_images").array().default(sql`ARRAY[]::text[]`),
  verificationStatus: text("verification_status").notNull().default("pending"),
  verificationIdPhoto: text("verification_id_photo"),
  isPremium: boolean("is_premium").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  totalRating: decimal("total_rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  completedJobs: integer("completed_jobs").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Jobs table (customer job postings)
export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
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

// Job applications table
export const jobApplications = pgTable("job_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  technicianId: varchar("technician_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  coverLetter: text("cover_letter"),
  proposedPrice: decimal("proposed_price", { precision: 10, scale: 2 }),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Reviews table
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  technicianId: varchar("technician_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  customerId: varchar("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  jobId: varchar("job_id").references(() => jobs.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  images: text("images").array().default(sql`ARRAY[]::text[]`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Messages table (for future messaging feature)
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  receiverId: varchar("receiver_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  technicianProfile: one(technicianProfiles, {
    fields: [users.id],
    references: [technicianProfiles.userId],
  }),
  jobs: many(jobs),
  reviewsGiven: many(reviews, { relationName: "customer_reviews" }),
  reviewsReceived: many(reviews, { relationName: "technician_reviews" }),
  sentMessages: many(messages, { relationName: "sent_messages" }),
  receivedMessages: many(messages, { relationName: "received_messages" }),
  applications: many(jobApplications),
}));

export const technicianProfilesRelations = relations(technicianProfiles, ({ one }) => ({
  user: one(users, {
    fields: [technicianProfiles.userId],
    references: [users.id],
  }),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  customer: one(users, {
    fields: [jobs.customerId],
    references: [users.id],
  }),
  applications: many(jobApplications),
  reviews: many(reviews),
}));

export const jobApplicationsRelations = relations(jobApplications, ({ one }) => ({
  job: one(jobs, {
    fields: [jobApplications.jobId],
    references: [jobs.id],
  }),
  technician: one(users, {
    fields: [jobApplications.technicianId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  technician: one(users, {
    fields: [reviews.technicianId],
    references: [users.id],
    relationName: "technician_reviews",
  }),
  customer: one(users, {
    fields: [reviews.customerId],
    references: [users.id],
    relationName: "customer_reviews",
  }),
  job: one(jobs, {
    fields: [reviews.jobId],
    references: [jobs.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
    relationName: "sent_messages",
  }),
  receiver: one(users, {
    fields: [messages.receiverId],
    references: [users.id],
    relationName: "received_messages",
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertTechnicianProfileSchema = createInsertSchema(technicianProfiles).omit({
  id: true,
  createdAt: true,
  totalRating: true,
  reviewCount: true,
  completedJobs: true,
});

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  applicationCount: true,
});

export const insertJobApplicationSchema = createInsertSchema(jobApplications).omit({
  id: true,
  createdAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertTechnicianProfile = z.infer<typeof insertTechnicianProfileSchema>;
export type TechnicianProfile = typeof technicianProfiles.$inferSelect;

export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobs.$inferSelect;

export type InsertJobApplication = z.infer<typeof insertJobApplicationSchema>;
export type JobApplication = typeof jobApplications.$inferSelect;

export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Extended types for frontend use
export type TechnicianWithProfile = User & {
  technicianProfile: TechnicianProfile | null;
};

export type JobWithCustomer = Job & {
  customer: User;
};

export type ReviewWithUsers = Review & {
  customer: User;
  technician: User;
};

export type JobApplicationWithDetails = JobApplication & {
  technician: TechnicianWithProfile;
  job: Job;
};

// Auth schemas for login/register
export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z.string().optional(),
  role: z.enum(["customer", "technician"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
