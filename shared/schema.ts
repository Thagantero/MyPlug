import { z } from "zod";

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
});

export const insertJobApplicationSchema = z.object({
  jobId: z.string(),
  technicianId: z.string(),
  coverLetter: z.string().optional(),
  proposedPrice: z.number(),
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
});
