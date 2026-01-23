import { eq, and, or, ilike, gte, lte, desc, sql, count } from "drizzle-orm";
import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { 
  loginSchema, 
  registerSchema, 
  insertJobSchema, 
  insertJobApplicationSchema,
  insertReviewSchema,
  insertTechnicianProfileSchema,
  insertInvoiceSchema,
  jobApplications,
  invoices,
  profileViews,
} from "@shared/schema";
import { z } from "zod";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashedPassword, salt] = stored.split(".");
  const hashedPasswordBuf = Buffer.from(hashedPassword, "hex");
  const suppliedPasswordBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedPasswordBuf, suppliedPasswordBuf);
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) return res.status(401).json({ message: "Unauthorized" });
  storage.getUser(req.session.userId).then(user => {
    if (!user || user.role !== "admin") return res.status(403).json({ message: "Forbidden" });
    next();
  }).catch(() => res.status(500).json({ message: "Server error" }));
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  const PgSession = connectPgSimple(session);

  app.use(session({
    store: new PgSession({ pool, tableName: "session", createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: process.env.NODE_ENV === "production", httpOnly: true, maxAge: 30*24*60*60*1000 },
  }));

  // ===== NOTIFICATIONS =====
  app.get("/api/notifications", requireAuth, async (req, res) => {
    try {
      const notifications = await storage.getNotifications(req.session.userId!);
      res.json(notifications);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get("/api/notifications/unread/count", requireAuth, async (req, res) => {
    try {
      const count = await storage.getUnreadCount(req.session.userId!);
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch unread count" });
    }
  });

  app.post("/api/notifications/:id/read", requireAuth, async (req, res) => {
    try {
      const notification = await storage.markAsRead(req.params.id);
      res.json(notification);
    } catch (err) {
      res.status(500).json({ message: "Failed to mark as read" });
    }
  });

  // ===== AUTH =====
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) return res.status(400).json({ message: "Email exists" });

      const hashedPassword = await hashPassword(data.password);
      const user = await storage.createUser({ ...data, password: hashedPassword });

      if (data.role === "technician") {
        await storage.createTechnicianProfile({ userId: user.id, category: "other", skills: [] });
      }

      req.session.userId = user.id;
      const { password: _, ...userWithoutPassword } = user;
      if (user.role === "technician") {
        const profile = await storage.getTechnicianProfile(user.id);
        return res.json({ ...userWithoutPassword, technicianProfile: profile });
      }
      res.json(userWithoutPassword);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      const user = await storage.getUserByEmail(data.email);
      if (!user) return res.status(401).json({ message: "Invalid email or password" });

      const validPassword = await comparePasswords(data.password, user.password);
      if (!validPassword) return res.status(401).json({ message: "Invalid email or password" });

      req.session.userId = user.id;
      const { password: _, ...userWithoutPassword } = user;
      if (user.role === "technician") {
        const profile = await storage.getTechnicianProfile(user.id);
        return res.json({ ...userWithoutPassword, technicianProfile: profile });
      }
      res.json(userWithoutPassword);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Login failed" });
    }
  });

  // ===== JOB ROUTE EXAMPLE =====
  // ===== TECHNICIANS =====
  app.get("/api/technicians", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string,
        district: req.query.district as string,
        minRating: req.query.minRating ? parseFloat(req.query.minRating as string) : undefined,
        priceMin: req.query.priceMin ? parseFloat(req.query.priceMin as string) : undefined,
        priceMax: req.query.priceMax ? parseFloat(req.query.priceMax as string) : undefined,
        searchQuery: req.query.q as string,
        featured: req.query.featured === "true",
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      };
      const results = await storage.searchTechnicians(filters);
      res.json(results);
    } catch (err) {
      res.status(500).json({ message: "Failed to search technicians" });
    }
  });

  app.get("/api/technicians/:id", async (req, res) => {
    const tech = await storage.getTechnicianWithProfile(req.params.id);
    if (!tech) return res.status(404).json({ message: "Technician not found" });

    // Track profile view
    if (req.session.userId && req.session.userId !== req.params.id) {
      try {
        await db.insert(profileViews).values({
          technicianId: req.params.id,
          viewerId: req.session.userId,
        });
        await db.update(technicianProfiles)
          .set({ profileViews: sql`COALESCE(profile_views, 0) + 1` })
          .where(eq(technicianProfiles.userId, req.params.id));
      } catch (e) {
        console.error("Failed to track profile view", e);
      }
    }

    res.json(tech);
  });

  // ===== JOBS =====

app.post("/api/jobs", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await storage.getUser(req.session.userId!);
    if (!user || user.role !== "customer") {
      return res.status(403).json({ message: "Only customers can post jobs" });
    }

    const data = insertJobSchema.parse({
      ...req.body,
      customerId: user.id,
    });

    // Create job
    const newJob = await storage.createJob({
      ...data,
      budgetMin: data.budgetMin?.toString() || null,
      budgetMax: data.budgetMax?.toString() || null,
      status: "open",
      createdAt: new Date(),
    });

    res.status(201).json(newJob); // ✅ Must use .json()
  } catch (err: any) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    console.error(err);
    res.status(500).json({ message: "Failed to post job" });
  }
});

  app.get("/api/jobs", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string,
        district: req.query.district as string,
        status: req.query.status as string || "open",
        q: req.query.q as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      };
      const results = await storage.searchJobs(filters);
      res.json(results);
    } catch (err) {
      res.status(500).json({ message: "Failed to search jobs" });
    }
  });

  app.get("/api/jobs/:id", async (req, res) => {
    const job = await storage.getJobWithCustomer(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  });

  app.post("/api/jobs/:id/apply", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "technician") {
        return res.status(403).json({ message: "Only technicians can apply for jobs" });
      }

      const jobId = req.params.id;
      const job = await storage.getJob(jobId);
      if (!job) return res.status(404).json({ message: "Job not found" });
      if (job.status !== "open") return res.status(400).json({ message: "Job is no longer open" });

      const existing = await storage.getApplicationByTechnicianAndJob(user.id, jobId);
      if (existing) return res.status(400).json({ message: "You have already applied for this job" });

      const data = insertJobApplicationSchema.parse({
        ...req.body,
        jobId,
        technicianId: user.id,
      });

      const application = await storage.createJobApplication({
        ...data,
        proposedPrice: data.proposedPrice?.toString() || null,
      });

      // Notify customer
      await storage.createNotification({
        userId: job.customerId,
        type: "job_application",
        entityId: application.id,
        message: `New application received for your job: ${job.title}`,
      });

      res.json(application);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Application failed" });
    }
  });

  app.get("/api/jobs/:id/applications", requireAuth, async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      if (!job) return res.status(404).json({ message: "Job not found" });

      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });

      if (job.customerId !== user.id && user.role !== "technician") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const applications = await storage.getJobApplications(req.params.id);

      // If it's a technician, only show their own application
      if (user.role === "technician" && job.customerId !== user.id) {
        return res.json(applications.filter(app => app.technicianId === user.id));
      }

      res.json(applications);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  // ===== ADMIN =====
  app.get("/api/admin/stats", requireAdmin, async (_req, res) => {
    const stats = await storage.getAdminStats();
    res.json(stats);
  });

  app.get("/api/admin/verifications/pending", requireAdmin, async (_req, res) => {
    const pending = await storage.getPendingVerifications();
    res.json(pending);
  });

  app.post("/api/admin/verifications/:id", requireAdmin, async (req, res) => {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const profile = await storage.updateVerificationStatus(req.params.id, status);
    res.json(profile);
  });

  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    const users = await storage.getAllUsers(req.query.q as string);
    res.json(users);
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    await storage.deleteUser(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/admin/jobs", requireAdmin, async (req, res) => {
    const jobs = await storage.searchJobs({ q: req.query.q as string });
    res.json(jobs);
  });

  app.post("/api/jobs/:id/status", requireAuth, async (req, res) => {
    try {
      const { status } = req.body;
      const job = await storage.getJob(req.params.id);
      if (!job) return res.status(404).json({ message: "Job not found" });
      if (job.customerId !== req.session.userId) return res.status(403).json({ message: "Unauthorized" });

      const updatedJob = await storage.updateJob(req.params.id, { status });
      res.json(updatedJob);
    } catch (err) {
      res.status(500).json({ message: "Failed to update job status" });
    }
  });

  app.post("/api/applications/:id/status", requireAuth, async (req, res) => {
    try {
      const { status } = req.body;
      const [application] = await db.select().from(jobApplications).where(eq(jobApplications.id, req.params.id)).limit(1);
      if (!application) return res.status(404).json({ message: "Application not found" });

      const job = await storage.getJob(application.jobId);
      if (!job || job.customerId !== req.session.userId) return res.status(403).json({ message: "Unauthorized" });

      const [updated] = await db.update(jobApplications).set({ status }).where(eq(jobApplications.id, req.params.id)).returning();

      if (status === "accepted") {
        await storage.updateJob(job.id, { status: "in_progress" });
      }

      // Notify technician
      await storage.createNotification({
        userId: application.technicianId,
        type: "application_status",
        entityId: application.id,
        message: `Your application for "${job.title}" has been ${status}`,
      });

      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to update application status" });
    }
  });

  app.get("/api/technicians/:id/reviews", async (req, res) => {
    const reviews = await storage.getReviewsForTechnician(req.params.id);
    res.json(reviews);
  });

  app.patch("/api/reviews/:id", requireAuth, async (req, res) => {
    try {
      const review = await storage.updateReview(req.params.id, req.body);
      if (!review) return res.status(404).json({ message: "Review not found" });
      res.json(review);
    } catch (err) {
      res.status(500).json({ message: "Failed to update review" });
    }
  });
  app.post("/api/technicians/:id/reviews", requireAuth, async (req, res) => {
    try {
      const data = insertReviewSchema.parse({
        ...req.body,
        customerId: req.session.userId,
        technicianId: req.params.id,
      });
      const review = await storage.createReview(data);

      // Notify technician
      await storage.createNotification({
        userId: req.params.id,
        type: "review",
        entityId: review.id,
        message: "You have received a new review!",
      });

      res.json(review);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // ===== STATS & DASHBOARD =====
  app.get("/api/jobs/customer/:id", requireAuth, async (req, res) => {
    const jobs = await storage.getJobsByCustomer(req.params.id);
    res.json(jobs);
  });

  app.get("/api/jobs/technician/:id", requireAuth, async (req, res) => {
    const applications = await storage.getApplicationsByTechnician(req.params.id);
    const jobs = applications.map(app => app.job);
    res.json(jobs);
  });

  app.get("/api/stats", async (_req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) return res.status(404).json({ message: "User not found" });
    const stats = await storage.getDashboardStats(user.id, user.role);
    res.json(stats);
  });

  app.get("/api/dashboard/activity", requireAuth, async (_req, res) => {
    // Placeholder for activity log
    res.json([]);
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "User not found" });

    const { password: _, ...userWithoutPassword } = user;
    if (user.role === "technician") {
      const profile = await storage.getTechnicianProfile(user.id);
      return res.json({ ...userWithoutPassword, technicianProfile: profile });
    }
    res.json(userWithoutPassword);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out" });
    });
  });

  app.patch("/api/users/me", requireAuth, async (req, res) => {
    try {
      const updates = req.body;
      const user = await storage.updateUser(req.session.userId!, updates);
      if (!user) return res.status(404).json({ message: "User not found" });
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (err) {
      res.status(500).json({ message: "Update failed" });
    }
  });

  app.patch("/api/technicians/me/profile", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "technician") {
        return res.status(403).json({ message: "Only technicians can update profiles" });
      }
      const profile = await storage.getTechnicianProfile(user.id);
      if (!profile) return res.status(404).json({ message: "Profile not found" });

      const updatedProfile = await storage.updateTechnicianProfile(profile.id, req.body);
      res.json(updatedProfile);
    } catch (err) {
      res.status(500).json({ message: "Update failed" });
    }
  });

  app.get("/api/admin/technicians", requireAdmin, async (req, res) => {
    try {
      const technicians = await storage.searchTechnicians({ limit: 100 });
      res.json(technicians);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch technicians" });
    }
  });

  app.post("/api/admin/technicians/:id/badge", requireAdmin, async (req, res) => {
    try {
      const { isPremium, verificationStatus } = req.body;
      const updates: any = {};
      if (typeof isPremium === "boolean") updates.isPremium = isPremium;
      if (verificationStatus) updates.verificationStatus = verificationStatus;

      const profile = await storage.updateTechnicianProfile(req.params.id, updates);
      if (!profile) return res.status(404).json({ message: "Profile not found" });
      res.json(profile);
    } catch (err) {
      res.status(500).json({ message: "Failed to update badge" });
    }
  });

  // ===== INVOICES =====
  app.post("/api/invoices", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "technician") {
        return res.status(403).json({ message: "Only technicians can create invoices" });
      }

      const data = insertInvoiceSchema.parse({
        ...req.body,
        technicianId: user.id,
      });

      const invoice = await storage.createInvoice({
        ...data,
        amount: data.amount.toString(),
      });
      res.json(invoice);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create invoice" });
    }
  });

  app.get("/api/invoices", requireAuth, async (req, res) => {
    try {
      const results = await storage.getInvoicesByUser(req.session.userId!);
      res.json(results);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  app.get("/api/jobs/:id/invoices", requireAuth, async (req, res) => {
    try {
      const results = await storage.getInvoicesByJob(req.params.id);
      res.json(results);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch job invoices" });
    }
  });

  app.patch("/api/invoices/:id/status", requireAuth, async (req, res) => {
    try {
      const { status } = req.body;
      const invoice = await storage.getInvoice(req.params.id);
      if (!invoice) return res.status(404).json({ message: "Invoice not found" });

      // Only customer can mark as paid (simulating payment)
      if (status === "paid" && invoice.customerId !== req.session.userId) {
        return res.status(403).json({ message: "Only the customer can pay the invoice" });
      }

      const updated = await storage.updateInvoiceStatus(req.params.id, status);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to update invoice status" });
    }
  });

  return httpServer;
}
