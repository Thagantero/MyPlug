import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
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
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const user = await storage.getUser(req.session.userId);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session setup with PostgreSQL store
  const PgSession = connectPgSimple(session);
  
  app.use(
    session({
      store: new PgSession({
        pool: pool,
        tableName: "session",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "tukusanye-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      },
    })
  );

  // ===== AUTH ROUTES =====
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Create user
      const hashedPassword = await hashPassword(data.password);
      const user = await storage.createUser({
        email: data.email,
        password: hashedPassword,
        fullName: data.fullName,
        phone: data.phone,
        role: data.role,
      });

      // If technician, create empty profile
      if (data.role === "technician") {
        await storage.createTechnicianProfile({
          userId: user.id,
          category: "other",
          skills: [],
        });
      }

      // Set session
      req.session.userId = user.id;

      // Return user (without password)
      const { password: _, ...userWithoutPassword } = user;
      
      // Include technician profile if applicable
      if (user.role === "technician") {
        const profile = await storage.getTechnicianProfile(user.id);
        return res.json({ ...userWithoutPassword, technicianProfile: profile });
      }

      res.json(userWithoutPassword);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Register error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const validPassword = await comparePasswords(data.password, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      req.session.userId = user.id;

      const { password: _, ...userWithoutPassword } = user;
      
      if (user.role === "technician") {
        const profile = await storage.getTechnicianProfile(user.id);
        return res.json({ ...userWithoutPassword, technicianProfile: profile });
      }

      res.json(userWithoutPassword);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "User not found" });
    }

    const { password: _, ...userWithoutPassword } = user;
    
    if (user.role === "technician") {
      const profile = await storage.getTechnicianProfile(user.id);
      return res.json({ ...userWithoutPassword, technicianProfile: profile });
    }

    res.json(userWithoutPassword);
  });

  // ===== TECHNICIAN ROUTES =====
  app.get("/api/technicians", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string | undefined,
        district: req.query.district as string | undefined,
        minRating: req.query.minRating ? Number(req.query.minRating) : undefined,
        priceMin: req.query.priceMin ? Number(req.query.priceMin) : undefined,
        priceMax: req.query.priceMax ? Number(req.query.priceMax) : undefined,
        searchQuery: req.query.q as string | undefined,
        featured: req.query.featured === "true",
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      };

      const technicians = await storage.searchTechnicians(filters);
      res.json(technicians);
    } catch (error) {
      console.error("Search technicians error:", error);
      res.status(500).json({ message: "Failed to fetch technicians" });
    }
  });

  app.get("/api/technicians/:id", async (req, res) => {
    try {
      const technician = await storage.getTechnicianWithProfile(req.params.id);
      if (!technician) {
        return res.status(404).json({ message: "Technician not found" });
      }
      res.json(technician);
    } catch (error) {
      console.error("Get technician error:", error);
      res.status(500).json({ message: "Failed to fetch technician" });
    }
  });

  app.get("/api/technicians/:id/reviews", async (req, res) => {
    try {
      const reviews = await storage.getReviewsForTechnician(req.params.id);
      res.json(reviews);
    } catch (error) {
      console.error("Get reviews error:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.put("/api/technicians/:id/profile", requireAuth, async (req, res) => {
    try {
      if (req.session.userId !== req.params.id) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const profile = await storage.getTechnicianProfile(req.params.id);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      const updated = await storage.updateTechnicianProfile(profile.id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // ===== JOB ROUTES =====
  app.get("/api/jobs", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string | undefined,
        district: req.query.district as string | undefined,
        status: req.query.status as string | undefined,
        customerId: req.query.customerId as string | undefined,
        q: req.query.q as string | undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      };

      const jobs = await storage.searchJobs(filters);
      res.json(jobs);
    } catch (error) {
      console.error("Search jobs error:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/applied", requireAuth, async (req, res) => {
    try {
      const jobs = await storage.getAppliedJobs(req.session.userId!);
      res.json(jobs);
    } catch (error) {
      console.error("Get applied jobs error:", error);
      res.status(500).json({ message: "Failed to fetch applied jobs" });
    }
  });

  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJobWithCustomer(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Get job error:", error);
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  app.get("/api/jobs/:id/applications", requireAuth, async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      // Only job owner can see applications
      if (job.customerId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const applications = await storage.getJobApplications(req.params.id);
      res.json(applications);
    } catch (error) {
      console.error("Get applications error:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.post("/api/jobs", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "customer") {
        return res.status(403).json({ message: "Only customers can post jobs" });
      }

      const data = insertJobSchema.parse({
        ...req.body,
        customerId: req.session.userId,
      });

      const job = await storage.createJob(data);
      res.json(job);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Create job error:", error);
      res.status(500).json({ message: "Failed to create job" });
    }
  });

  app.post("/api/jobs/:id/apply", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "technician") {
        return res.status(403).json({ message: "Only technicians can apply" });
      }

      const job = await storage.getJob(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      if (job.status !== "open") {
        return res.status(400).json({ message: "Job is not open for applications" });
      }

      // Check if already applied
      const existing = await storage.getApplicationByTechnicianAndJob(req.session.userId!, req.params.id);
      if (existing) {
        return res.status(400).json({ message: "You have already applied to this job" });
      }

      const application = await storage.createJobApplication({
        jobId: req.params.id,
        technicianId: req.session.userId!,
        coverLetter: req.body.coverLetter,
        proposedPrice: req.body.proposedPrice,
      });

      res.json(application);
    } catch (error: any) {
      console.error("Apply job error:", error);
      res.status(500).json({ message: "Failed to apply" });
    }
  });

  // ===== REVIEW ROUTES =====
  app.post("/api/reviews", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "customer") {
        return res.status(403).json({ message: "Only customers can leave reviews" });
      }

      const data = insertReviewSchema.parse({
        ...req.body,
        customerId: req.session.userId,
      });

      const review = await storage.createReview(data);
      res.json(review);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Create review error:", error);
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // ===== STATS ROUTES =====
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const stats = await storage.getDashboardStats(user.id, user.role);
      res.json(stats);
    } catch (error) {
      console.error("Get dashboard stats error:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/api/dashboard/activity", requireAuth, async (req, res) => {
    // Return empty activity for now - can be implemented later
    res.json([]);
  });

  // ===== ADMIN ROUTES =====
  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const search = req.query.search as string | undefined;
      const users = await storage.getAllUsers(search);
      res.json(users.map(u => {
        const { password: _, ...userWithoutPassword } = u;
        return userWithoutPassword;
      }));
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.role === "admin") {
        return res.status(403).json({ message: "Cannot delete admin users" });
      }

      await storage.deleteUser(req.params.id);
      res.json({ message: "User deleted" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.get("/api/admin/verifications/pending", requireAdmin, async (req, res) => {
    try {
      const pending = await storage.getPendingVerifications();
      res.json(pending);
    } catch (error) {
      console.error("Get pending verifications error:", error);
      res.status(500).json({ message: "Failed to fetch verifications" });
    }
  });

  app.post("/api/admin/verifications/:id", requireAdmin, async (req, res) => {
    try {
      const { status } = req.body;
      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const profile = await storage.updateVerificationStatus(req.params.id, status);
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }

      res.json(profile);
    } catch (error) {
      console.error("Update verification error:", error);
      res.status(500).json({ message: "Failed to update verification" });
    }
  });

  app.get("/api/admin/jobs", requireAdmin, async (req, res) => {
    try {
      const jobs = await storage.searchJobs({ limit: 100 });
      res.json(jobs);
    } catch (error) {
      console.error("Get jobs error:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  return httpServer;
}
