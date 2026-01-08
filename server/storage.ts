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
}

export class DatabaseStorage implements IStorage {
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
  getApplicationsByTechnician(technicianId: string): Promise<JobApplicationWithDetails[]>;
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
    const result = await db.delete(users).where(eq(users.id, id));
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
    const conditions = [eq(users.role, "technician")];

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

    // Apply filters
    if (filters.category) {
      results = results.filter(t => t.technicianProfile?.category === filters.category);
    }
    if (filters.district) {
      results = results.filter(t => t.technicianProfile?.district === filters.district);
    }
    if (filters.minRating) {
      results = results.filter(t => {
        const rating = t.technicianProfile?.totalRating ? parseFloat(t.technicianProfile.totalRating) : 0;
        return rating >= filters.minRating!;
      });
    }
    if (filters.priceMin) {
      results = results.filter(t => {
        const min = t.technicianProfile?.priceMin ? parseFloat(t.technicianProfile.priceMin) : 0;
        return min >= filters.priceMin!;
      });
    }
    if (filters.priceMax) {
      results = results.filter(t => {
        const max = t.technicianProfile?.priceMax ? parseFloat(t.technicianProfile.priceMax) : Infinity;
        return max <= filters.priceMax!;
      });
    }
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      results = results.filter(t => 
        t.fullName.toLowerCase().includes(query) ||
        t.technicianProfile?.skills?.some(s => s.toLowerCase().includes(query)) ||
        t.technicianProfile?.bio?.toLowerCase().includes(query)
      );
    }
    if (filters.featured) {
      results = results.filter(t => t.technicianProfile?.isFeatured);
    }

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
    const [profile] = await db
      .update(technicianProfiles)
      .set({ verificationStatus: status })
      .where(eq(technicianProfiles.id, profileId))
      .returning();
    return profile || undefined;
  }

  // Jobs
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

    return {
      ...result.jobs,
      customer: result.users,
    };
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

    let jobsWithCustomer = results.map(row => ({
      ...row.jobs,
      customer: row.users,
    }));

    if (filters.category) {
      jobsWithCustomer = jobsWithCustomer.filter(j => j.category === filters.category);
    }
    if (filters.district) {
      jobsWithCustomer = jobsWithCustomer.filter(j => j.district === filters.district);
    }
    if (filters.status) {
      jobsWithCustomer = jobsWithCustomer.filter(j => j.status === filters.status);
    }
    if (filters.customerId) {
      jobsWithCustomer = jobsWithCustomer.filter(j => j.customerId === filters.customerId);
    }
    if (filters.q) {
      const query = filters.q.toLowerCase();
      jobsWithCustomer = jobsWithCustomer.filter(j =>
        j.title.toLowerCase().includes(query) ||
        j.description.toLowerCase().includes(query)
      );
    }

    return jobsWithCustomer.slice(0, filters.limit || 50);
  }

  async getAppliedJobs(technicianId: string): Promise<JobWithCustomer[]> {
    const applications = await db
      .select()
      .from(jobApplications)
      .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
      .innerJoin(users, eq(jobs.customerId, users.id))
      .where(eq(jobApplications.technicianId, technicianId))
      .orderBy(desc(jobApplications.createdAt));

    return applications.map(row => ({
      ...row.jobs,
      customer: row.users,
    }));
  }

  // Job Applications
  async createJobApplication(application: InsertJobApplication): Promise<JobApplication> {
    const [created] = await db.insert(jobApplications).values(application).returning();
    
    // Increment application count on job
    await db
      .update(jobs)
      .set({ applicationCount: sql`${jobs.applicationCount} + 1` })
      .where(eq(jobs.id, application.jobId));

    return created;
  }

  async getJobApplications(jobId: string): Promise<JobApplicationWithDetails[]> {
    const applications = await db
      .select()
      .from(jobApplications)
      .innerJoin(users, eq(jobApplications.technicianId, users.id))
      .leftJoin(technicianProfiles, eq(users.id, technicianProfiles.userId))
      .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
      .where(eq(jobApplications.jobId, jobId))
      .orderBy(desc(jobApplications.createdAt));

    return applications.map(row => ({
      ...row.job_applications,
      technician: {
        ...row.users,
        technicianProfile: row.technician_profiles,
      },
      job: row.jobs,
    }));
  }

  async getApplicationByTechnicianAndJob(technicianId: string, jobId: string): Promise<JobApplication | undefined> {
    const [app] = await db
      .select()
      .from(jobApplications)
      .where(and(
        eq(jobApplications.technicianId, technicianId),
        eq(jobApplications.jobId, jobId)
      ));
    return app || undefined;
  }

  // Reviews
  async createReview(review: InsertReview): Promise<Review> {
    const [created] = await db.insert(reviews).values(review).returning();
    await this.updateTechnicianRating(review.technicianId);
    return created;
  }

  async getReviewsForTechnician(technicianId: string): Promise<ReviewWithUsers[]> {
    const results = await db
      .select()
      .from(reviews)
      .innerJoin(users, eq(reviews.customerId, users.id))
      .where(eq(reviews.technicianId, technicianId))
      .orderBy(desc(reviews.createdAt));

    const techUser = await this.getUser(technicianId);
    if (!techUser) return [];

    return results.map(row => ({
      ...row.reviews,
      customer: row.users,
      technician: techUser,
    }));
  }

  async updateReview(id: string, updates: Partial<Review>): Promise<Review | undefined> {
    const [review] = await db.update(reviews).set(updates).where(eq(reviews.id, id)).returning();
    return review || undefined;
  }

  async updateTechnicianRating(technicianId: string): Promise<void> {
    const result = await db
      .select({
        avgRating: sql<string>`AVG(${reviews.rating})::numeric(3,2)`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(reviews)
      .where(eq(reviews.technicianId, technicianId));

    const { avgRating, count: reviewCount } = result[0] || { avgRating: "0", count: 0 };

    await db
      .update(technicianProfiles)
      .set({
        totalRating: avgRating || "0",
        reviewCount: reviewCount || 0,
      })
      .where(eq(technicianProfiles.userId, technicianId));
  }

  // Stats
  async getStats(): Promise<{ technicians: number; jobs: number; reviews: number }> {
    const [techCount] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(technicianProfiles);

    const [jobCount] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(jobs);

    const [reviewCount] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(reviews);

    return {
      technicians: techCount?.count || 0,
      jobs: jobCount?.count || 0,
      reviews: reviewCount?.count || 0,
    };
  }

  async getAdminStats(): Promise<{
    totalUsers: number;
    totalTechnicians: number;
    totalCustomers: number;
    totalJobs: number;
    pendingVerifications: number;
    totalReviews: number;
  }> {
    const [userCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(users);
    const [techCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(users).where(eq(users.role, "technician"));
    const [customerCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(users).where(eq(users.role, "customer"));
    const [jobCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(jobs);
    const [pendingCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(technicianProfiles).where(eq(technicianProfiles.verificationStatus, "pending"));
    const [reviewCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(reviews);

    return {
      totalUsers: userCount?.count || 0,
      totalTechnicians: techCount?.count || 0,
      totalCustomers: customerCount?.count || 0,
      totalJobs: jobCount?.count || 0,
      pendingVerifications: pendingCount?.count || 0,
      totalReviews: reviewCount?.count || 0,
    };
  }

  async getDashboardStats(userId: string, role: string): Promise<any> {
    if (role === "technician") {
      const [profile] = await db.select().from(technicianProfiles).where(eq(technicianProfiles.userId, userId));
      const [appCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(jobApplications).where(eq(jobApplications.technicianId, userId));
      
      const [completedJobCount] = await db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(jobApplications)
        .innerJoin(jobs, eq(jobApplications.jobId, jobs.id))
        .where(and(
          eq(jobApplications.technicianId, userId),
          eq(jobApplications.status, "accepted"),
          eq(jobs.status, "completed")
        ));

      return {
        completedJobs: completedJobCount?.count || profile?.completedJobs || 0,
        averageRating: profile?.totalRating ? parseFloat(profile.totalRating) : 0,
        pendingApplications: appCount?.count || 0,
        totalViews: profile?.profileViews || 0,
      };
    } else if (role === "customer") {
      const [jobCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(jobs).where(eq(jobs.customerId, userId));
      const [completedCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(jobs).where(and(eq(jobs.customerId, userId), eq(jobs.status, "completed")));
      const [pendingCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(jobs).where(and(eq(jobs.customerId, userId), eq(jobs.status, "in_progress")));
      const [reviewCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(reviews).where(eq(reviews.customerId, userId));

      return {
        totalJobs: jobCount?.count || 0,
        completedJobs: completedCount?.count || 0,
        pendingApplications: pendingCount?.count || 0,
        totalReviews: reviewCount?.count || 0,
      };
    }

    return {};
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
      jobId: row.job_applications.jobId,
      job: row.jobs,
      technician: {
        ...row.users,
        technicianProfile: row.technician_profiles,
      },
    }));
  }

  // Invoices
  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [created] = await db.insert(invoices).values(invoice).returning();
    return created;
  }

  async getInvoice(id: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice || undefined;
  }

  async getInvoicesByJob(jobId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.jobId, jobId)).orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByUser(userId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(or(eq(invoices.technicianId, userId), eq(invoices.customerId, userId))).orderBy(desc(invoices.createdAt));
  }

  async updateInvoiceStatus(id: string, status: string): Promise<Invoice | undefined> {
    const [updated] = await db.update(invoices).set({ status }).where(eq(invoices.id, id)).returning();
    return updated || undefined;
  }
}

export const storage = new DatabaseStorage();
