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
  app.post("/api/jobs", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user || user.role !== "customer") return res.status(403).json({ message: "Only customers can post jobs" });

      const data = insertJobSchema.parse({ ...req.body, customerId: req.session.userId });
      const job = await storage.createJob(data);
      res.json(job);
    } catch (err: any) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create job" });
    }
  });

  return httpServer;
}
