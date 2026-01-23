import { 
  users, 
  technicianProfiles, 
  jobs, 
  jobApplications, 
  reviews,
  messages,
  invoices,
  type User, 
  type InsertUser,
  type TechnicianProfile,
  type InsertTechnicianProfile,
  type Job,
  type InsertJob,
  type JobApplication,
  type InsertJobApplication,
  type Review,
  type InsertReview,
  type Invoice,
  type InsertInvoice,
  type TechnicianWithProfile,
  type JobWithCustomer,
  type ReviewWithUsers,
  type JobApplicationWithDetails,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, ilike, gte, lte, desc, sql, count } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(search?: string): Promise<User[]>;

  // Technician Profiles
  getTechnicianProfile(userId: string): Promise<TechnicianProfile | undefined>;
  createTechnicianProfile(profile: InsertTechnicianProfile): Promise<TechnicianProfile>;
  updateTechnicianProfile(id: string, updates: Partial<InsertTechnicianProfile>): Promise<TechnicianProfile | undefined>;

  // Technicians (with profiles)
  getTechnicianWithProfile(userId: string): Promise<TechnicianWithProfile | undefined>;
  searchTechnicians(filters: {
    category?: string;
    district?: string;
    minRating?: number;
    priceMin?: number;
    priceMax?: number;
    searchQuery?: string;
    featured?: boolean;
    limit?: number;
  }): Promise<TechnicianWithProfile[]>;
  getPendingVerifications(): Promise<{ user: User; profile: TechnicianProfile }[]>;
  updateVerificationStatus(profileId: string, status: string): Promise<TechnicianProfile | undefined>;

  // Jobs
  getJob(id: string): Promise<Job | undefined>;
  getJobWithCustomer(id: string): Promise<JobWithCustomer | undefined>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, updates: Partial<InsertJob>): Promise<Job | undefined>;
  deleteJob(id: string): Promise<boolean>;
  searchJobs(filters: {
    category?: string;
    district?: string;
    status?: string;
    customerId?: string;
    q?: string;
    limit?: number;
  }): Promise<JobWithCustomer[]>;
  getAppliedJobs(technicianId: string): Promise<JobWithCustomer[]>;

  // Job Applications
  createJobApplication(application: InsertJobApplication): Promise<JobApplication>;
  getJobApplications(jobId: string): Promise<JobApplicationWithDetails[]>;
  getApplicationByTechnicianAndJob(technicianId: string, jobId: string): Promise<JobApplication | undefined>;

  // Reviews
  createReview(review: InsertReview): Promise<Review>;
  getReviewsForTechnician(technicianId: string): Promise<ReviewWithUsers[]>;
  updateReview(id: string, updates: Partial<Review>): Promise<Review | undefined>;
  updateTechnicianRating(technicianId: string): Promise<void>;

  // Invoices
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  getInvoice(id: string): Promise<Invoice | undefined>;
  getInvoicesByJob(jobId: string): Promise<Invoice[]>;
  getInvoicesByUser(userId: string): Promise<Invoice[]>;
  updateInvoiceStatus(id: string, status: string): Promise<Invoice | undefined>;

  // Stats
  getStats(): Promise<{ technicians: number; jobs: number; reviews: number }>;
  getAdminStats(): Promise<{
    totalUsers: number;
    totalTechnicians: number;
    totalCustomers: number;
    totalJobs: number;
    pendingVerifications: number;
    totalReviews: number;
  }>;
  getDashboardStats(userId: string, role: string): Promise<any>;
  getJobsByCustomer(customerId: string): Promise<Job[]>;
  // Notifications
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(userId: string): Promise<Notification[]>;
  getUnreadCount(userId: string): Promise<number>;
  markAsRead(id: string): Promise<Notification | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    await db.delete(users).where(eq(users.id, id));
    return true;
  }

  async getAllUsers(search?: string): Promise<User[]> {
    if (search) {
      return db.select().from(users).where(
        or(
          ilike(users.fullName, `%${search}%`),
          ilike(users.email, `%${search}%`)
        )
      ).orderBy(desc(users.createdAt));
    }
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Technician Profiles
  async getTechnicianProfile(userId: string): Promise<TechnicianProfile | undefined> {
    const [profile] = await db.select().from(technicianProfiles).where(eq(technicianProfiles.userId, userId));
    return profile || undefined;
  }

  async createTechnicianProfile(profile: InsertTechnicianProfile): Promise<TechnicianProfile> {
    const [created] = await db.insert(technicianProfiles).values(profile).returning();
    return created;
  }

  async updateTechnicianProfile(id: string, updates: Partial<InsertTechnicianProfile>): Promise<TechnicianProfile | undefined> {
    const [profile] = await db.update(technicianProfiles).set(updates).where(eq(technicianProfiles.id, id)).returning();
    return profile || undefined;
  }

  // Technicians with Profiles
  async getTechnicianWithProfile(userId: string): Promise<TechnicianWithProfile | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) return undefined;

    const [profile] = await db.select().from(technicianProfiles).where(eq(technicianProfiles.userId, userId));

    return {
      ...user,
      technicianProfile: profile || null,
    };
  }

  async searchTechnicians(filters: {
    category?: string;
    district?: string;
    minRating?: number;
    priceMin?: number;
    priceMax?: number;
    searchQuery?: string;
    featured?: boolean;
    limit?: number;
  }): Promise<TechnicianWithProfile[]> {
    const techUsers = await db
      .select()
      .from(users)
      .leftJoin(technicianProfiles, eq(users.id, technicianProfiles.userId))
      .where(eq(users.role, "technician"))
      .orderBy(desc(technicianProfiles.totalRating));

    let results = techUsers
      .map(row => ({
        ...row.users,
        technicianProfile: row.technician_profiles,
      }));

    if (filters.category) results = results.filter(t => t.technicianProfile?.category === filters.category);
    if (filters.district) results = results.filter(t => t.technicianProfile?.district === filters.district);
    if (filters.minRating) results = results.filter(t => parseFloat(t.technicianProfile?.totalRating || "0") >= filters.minRating!);
    if (filters.priceMin) results = results.filter(t => parseFloat(t.technicianProfile?.priceMin || "0") >= filters.priceMin!);
    if (filters.priceMax) results = results.filter(t => parseFloat(t.technicianProfile?.priceMax || "Infinity") <= filters.priceMax!);
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      results = results.filter(t => t.fullName.toLowerCase().includes(q) || t.technicianProfile?.skills?.some(s => s.toLowerCase().includes(q)));
    }
    if (filters.featured) results = results.filter(t => t.technicianProfile?.isFeatured);

    return results.slice(0, filters.limit || 50);
  }

  async getPendingVerifications(): Promise<{ user: User; profile: TechnicianProfile }[]> {
    const pending = await db
      .select()
      .from(technicianProfiles)
      .innerJoin(users, eq(technicianProfiles.userId, users.id))
      .where(eq(technicianProfiles.verificationStatus, "pending"));

    return pending.map(row => ({
      user: row.users,
      profile: row.technician_profiles,
    }));
  }

  async updateVerificationStatus(profileId: string, status: string): Promise<TechnicianProfile | undefined> {
    const [profile] = await db.update(technicianProfiles).set({ verificationStatus: status }).where(eq(technicianProfiles.id, profileId)).returning();
    return profile || undefined;
  }

// ----------------------
// Jobs & Job Applications
// ----------------------

async getJob(id: string): Promise<Job | undefined> {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
  return job || undefined;
}

async getJobWithCustomer(id: string): Promise<JobWithCustomer | undefined> {
  const [result] = await db
    .select()
    .from(jobs)
    .innerJoin(users, eq(jobs.customerId, users.id))
    .where(eq(jobs.id, id));

  if (!result) return undefined;

  return { ...result.jobs, customer: result.users };
}

async createJob(job: InsertJob): Promise<Job> {
  const [created] = await db.insert(jobs).values(job).returning();
  return created;
}

async updateJob(id: string, updates: Partial<InsertJob>): Promise<Job | undefined> {
  const [job] = await db.update(jobs).set(updates).where(eq(jobs.id, id)).returning();
  return job || undefined;
}

async deleteJob(id: string): Promise<boolean> {
  await db.delete(jobs).where(eq(jobs.id, id));
  return true;
}

async searchJobs(filters: {
  category?: string;
  district?: string;
  status?: string;
  customerId?: string;
  q?: string;
  limit?: number;
}): Promise<JobWithCustomer[]> {
  const results = await db
    .select()
    .from(jobs)
    .innerJoin(users, eq(jobs.customerId, users.id))
    .orderBy(desc(jobs.createdAt))
    .limit(filters.limit || 50);

  let jobsWithCustomer = results.map(row => ({ ...row.jobs, customer: row.users }));

  if (filters.category) jobsWithCustomer = jobsWithCustomer.filter(j => j.category === filters.category);
  if (filters.district) jobsWithCustomer = jobsWithCustomer.filter(j => j.district === filters.district);
  if (filters.status) jobsWithCustomer = jobsWithCustomer.filter(j => j.status === filters.status);
  if (filters.customerId) jobsWithCustomer = jobsWithCustomer.filter(j => j.customerId === filters.customerId);
  if (filters.q) {
    const q = filters.q.toLowerCase();
    jobsWithCustomer = jobsWithCustomer.filter(
      j => j.title.toLowerCase().includes(q) || j.description.toLowerCase().includes(q)
    );
  }

  return jobsWithCustomer;
}

// ----------------------
// Applied Jobs & Job Applications (Technician Dashboard)
// ----------------------

/**
 * Fetch all jobs a technician has applied to, including job and customer details.
 * Properly aliases customer and technician to avoid conflicts.
 * Ensures `job.title` and `job.status` are always included for the dashboard.
 */
async getAppliedJobs(technicianId: string): Promise<JobApplicationWithDetails[]> {
  const results = await db
    .select({
      job_application: jobApplications,
      job: jobs,
      customer: users.as("customer"),
      technician: users.as("technician"),
      technician_profile: technicianProfiles,
    })
    .from(jobApplications)
    .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))                                   // Job info
    .innerJoin(users.as("customer"), eq(jobs.customerId, sql`customer.id`))              // Customer info
    .innerJoin(users.as("technician"), eq(jobApplications.technicianId, sql`technician.id`)) // Technician info
    .leftJoin(technicianProfiles, eq(sql`technician.id`, technicianProfiles.userId))     // Technician profile
    .where(eq(jobApplications.technicianId, technicianId))
    .orderBy(desc(jobApplications.createdAt));

  return results.map(row => ({
    ...row.job_application,
    job: row.job,                    // include job with title & status
    customer: row.customer,          // customer details
    technician: {
      ...row.technician,
      technicianProfile: row.technician_profile,
    },
  }));
}

/**
 * Create a new job application and increment the job's application count.
 * Returns the application with full job info for frontend.
 */
async createJobApplication(application: InsertJobApplication): Promise<JobApplicationWithDetails> {
  const [created] = await db.insert(jobApplications).values(application).returning();

  // Increment the job's application count
  await db.update(jobs)
    .set({ applicationCount: sql`${jobs.applicationCount} + 1` })
    .where(eq(jobs.id, application.jobId));

  // Fetch the newly created application with job & customer info
  const [appWithJob] = await db
    .select({
      job_application: jobApplications,
      job: jobs,
      customer: users.as("customer"),
    })
    .from(jobApplications)
    .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
    .innerJoin(users.as("customer"), eq(jobs.customerId, sql`customer.id`))
    .where(eq(jobApplications.id, created.id));

  return {
    ...appWithJob.job_application,
    job: appWithJob.job,
    customer: appWithJob.customer,
  };
}

/**
 * Get all applications for a specific job, including technician info and profile.
 */
async getJobApplications(jobId: string): Promise<JobApplicationWithDetails[]> {
  const apps = await db
    .select({
      job_application: jobApplications,
      job: jobs,
      technician: users.as("technician"),
      technician_profile: technicianProfiles,
    })
    .from(jobApplications)
    .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
    .innerJoin(users.as("technician"), eq(jobApplications.technicianId, sql`technician.id`))
    .leftJoin(technicianProfiles, eq(sql`technician.id`, technicianProfiles.userId))
    .where(eq(jobApplications.jobId, jobId))
    .orderBy(desc(jobApplications.createdAt));

  return apps.map(row => ({
    ...row.job_application,
    job: row.job,
    technician: {
      ...row.technician,
      technicianProfile: row.technician_profile,
    },
  }));
}

/**
 * Get all applications submitted by a technician with full job and customer info.
 */
async getApplicationsByTechnician(technicianId: string): Promise<JobApplicationWithDetails[]> {
  return this.getAppliedJobs(technicianId); // Reuse unified method
}

  // Reviews
  async createReview(review: InsertReview): Promise<Review> {
    const [created] = await db.insert(reviews).values(review).returning();
    await this.updateTechnicianRating(review.technicianId);
    return created;
  }

  async getReviewsForTechnician(technicianId: string): Promise<ReviewWithUsers[]> {
    const results = await db.select().from(reviews).innerJoin(users, eq(reviews.customerId, users.id)).where(eq(reviews.technicianId, technicianId)).orderBy(desc(reviews.createdAt));
    const techUser = await this.getUser(technicianId);
    if (!techUser) return [];
    return results.map(row => ({ ...row.reviews, customer: row.users, technician: techUser }));
  }

  async updateReview(id: string, updates: Partial<Review>): Promise<Review | undefined> {
    const [review] = await db.update(reviews).set(updates).where(eq(reviews.id, id)).returning();
    return review || undefined;
  }

  async updateTechnicianRating(technicianId: string): Promise<void> {
    const result = await db.select({ avgRating: sql<string>`AVG(${reviews.rating})::numeric(3,2)`, count: sql<number>`COUNT(*)::int` }).from(reviews).where(eq(reviews.technicianId, technicianId));
    const { avgRating, count: reviewCount } = result[0] || { avgRating: "0", count: 0 };
    await db.update(technicianProfiles).set({ totalRating: avgRating || "0", reviewCount: reviewCount || 0 }).where(eq(technicianProfiles.userId, technicianId));
  }

  // Stats
  async getStats(): Promise<{ technicians: number; jobs: number; reviews: number }> {
    const [t] = await db.select({ count: count() }).from(technicianProfiles);
    const [j] = await db.select({ count: count() }).from(jobs);
    const [r] = await db.select({ count: count() }).from(reviews);
    return { technicians: t.count, jobs: j.count, reviews: r.count };
  }

  async getAdminStats(): Promise<any> {
    const [u] = await db.select({ count: count() }).from(users);
    const [t] = await db.select({ count: count() }).from(users).where(eq(users.role, "technician"));
    const [c] = await db.select({ count: count() }).from(users).where(eq(users.role, "customer"));
    const [j] = await db.select({ count: count() }).from(jobs);
    const [p] = await db.select({ count: count() }).from(technicianProfiles).where(eq(technicianProfiles.verificationStatus, "pending"));
    const [r] = await db.select({ count: count() }).from(reviews);
    return { totalUsers: u.count, totalTechnicians: t.count, totalCustomers: c.count, totalJobs: j.count, pendingVerifications: p.count, totalReviews: r.count };
  }

  async getDashboardStats(userId: string, role: string): Promise<any> {
    if (role === "technician") {
      const [profile] = await db.select().from(technicianProfiles).where(eq(technicianProfiles.userId, userId));
      const [appCount] = await db.select({ count: count() }).from(jobApplications).where(eq(jobApplications.technicianId, userId));
      const [comp] = await db.select({ count: count() }).from(jobApplications).innerJoin(jobs, eq(jobApplications.jobId, jobs.id)).where(and(eq(jobApplications.technicianId, userId), eq(jobApplications.status, "accepted"), eq(jobs.status, "completed")));
      return { completedJobs: comp.count || profile?.completedJobs || 0, averageRating: parseFloat(profile?.totalRating || "0"), pendingApplications: appCount.count, totalViews: profile?.profileViews || 0 };
    }
    const [j] = await db.select({ count: count() }).from(jobs).where(eq(jobs.customerId, userId));
    const [c] = await db.select({ count: count() }).from(jobs).where(and(eq(jobs.customerId, userId), eq(jobs.status, "completed")));
    const [p] = await db.select({ count: count() }).from(jobs).where(and(eq(jobs.customerId, userId), eq(jobs.status, "in_progress")));
    const [r] = await db.select({ count: count() }).from(reviews).where(eq(reviews.customerId, userId));
    return { totalJobs: j.count, completedJobs: c.count, pendingApplications: p.count, totalReviews: r.count };
  }

  async getJobsByCustomer(customerId: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.customerId, customerId)).orderBy(desc(jobs.createdAt));
  }

  async getApplicationsByTechnician(technicianId: string): Promise<JobApplicationWithDetails[]> {
    const results = await db
      .select({
        job_applications: jobApplications,
        users: users,
        technician_profiles: technicianProfiles,
        jobs: jobs,
      })
      .from(jobApplications)
      .innerJoin(users, eq(jobApplications.technicianId, users.id))
      .leftJoin(technicianProfiles, eq(users.id, technicianProfiles.userId))
      .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
      .where(eq(jobApplications.technicianId, technicianId))
      .orderBy(desc(jobApplications.createdAt));

    return results.map(row => ({
      ...row.job_applications,
      job: row.jobs,
      technician: {
        ...row.users,
        technicianProfile: row.technician_profiles,
      },
    }));
  }

  // Notifications
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [n] = await db.insert(notifications).values(notification).returning();
    return n;
  }
  async getNotifications(userId: string): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }
  async getUnreadCount(userId: string): Promise<number> {
    const [c] = await db.select({ count: count() }).from(notifications).where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return Number(c.count);
  }
  async markAsRead(id: string): Promise<Notification | undefined> {
    const [n] = await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id)).returning();
    return n || undefined;
  }

  // Invoices
  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [created] = await db.insert(invoices).values(invoice).returning();
    return created;
  }
  async getInvoice(id: string): Promise<Invoice | undefined> {
    const [i] = await db.select().from(invoices).where(eq(invoices.id, id));
    return i || undefined;
  }
  async getInvoicesByJob(jobId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.jobId, jobId)).orderBy(desc(invoices.createdAt));
  }
  async getInvoicesByUser(userId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(or(eq(invoices.technicianId, userId), eq(invoices.customerId, userId))).orderBy(desc(invoices.createdAt));
  }
  async updateInvoiceStatus(id: string, status: string): Promise<Invoice | undefined> {
    const [i] = await db.update(invoices).set({ status }).where(eq(invoices.id, id)).returning();
    return i || undefined;
  }
}

export const storage = new DatabaseStorage();
