import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { Loader2, User, Phone, Mail, Shield, Briefcase, MapPin, Award, Image as ImageIcon } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";

const userSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().optional(),
});

const technicianSchema = z.object({
  bio: z.string().optional(),
  experience: z.coerce.number().optional(),
  town: z.string().optional(),
  district: z.string().optional(),
  category: z.string(),
  skills: z.string(), // comma separated
  certificates: z.string(), // comma separated
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  priceUnit: z.string().optional(),
});

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const userForm = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phone: user?.phone || "",
    },
  });

  const techForm = useForm({
    resolver: zodResolver(technicianSchema),
    defaultValues: {
      bio: user?.technicianProfile?.bio || "",
      experience: user?.technicianProfile?.experience || 0,
      town: user?.technicianProfile?.town || "",
      district: user?.technicianProfile?.district || "",
      category: user?.technicianProfile?.category || "other",
      skills: user?.technicianProfile?.skills?.join(", ") || "",
      certificates: user?.technicianProfile?.certificates?.join(", ") || "",
      priceMin: user?.technicianProfile?.priceMin ? Number(user.technicianProfile.priceMin) : 0,
      priceMax: user?.technicianProfile?.priceMax ? Number(user.technicianProfile.priceMax) : 0,
      priceUnit: user?.technicianProfile?.priceUnit || "hour",
    },
  });

  const userMutation = useMutation({
    mutationFn: async (data: z.infer<typeof userSchema>) => {
      const res = await apiRequest("PATCH", "/api/users/me", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Success", description: "Profile updated successfully" });
    },
  });

  const techMutation = useMutation({
    mutationFn: async (data: any) => {
      const formattedData = {
        ...data,
        skills: typeof data.skills === 'string' ? data.skills.split(",").map((s: string) => s.trim()).filter(Boolean) : data.skills,
        certificates: typeof data.certificates === 'string' ? data.certificates.split(",").map((s: string) => s.trim()).filter(Boolean) : data.certificates,
      };
      const res = await apiRequest("PATCH", "/api/technicians/me/profile", formattedData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Success", description: "Technician profile updated" });
    },
  });

  if (!user) return null;

  return (
    <Layout>
      <div className="container mx-auto py-8 max-w-4xl px-4">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        <div className="grid gap-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...userForm}>
                <form onSubmit={userForm.handleSubmit((data) => userMutation.mutate(data))} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <FormField
                      control={userForm.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={userForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button type="submit" disabled={userMutation.isPending}>
                    {userMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {user.role === "technician" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Technician Profile Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...techForm}>
                  <form onSubmit={techForm.handleSubmit((data) => techMutation.mutate(data))} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={techForm.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Primary Category</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {CATEGORIES.map((cat) => (
                                  <SelectItem key={cat.id} value={cat.id}>
                                    {cat.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={techForm.control}
                        name="experience"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Experience (Years)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={techForm.control}
                      name="skills"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skills (Comma separated)</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Plumbing, Leak Repair, Pipe Fitting..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={techForm.control}
                      name="certificates"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Certificates (Comma separated)</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="NITA Grade 1, Safety Training..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={techForm.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Professional Bio</FormLabel>
                          <FormControl>
                            <Textarea {...field} className="min-h-[120px]" placeholder="Tell customers about your expertise..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid md:grid-cols-3 gap-4">
                      <FormField
                        control={techForm.control}
                        name="priceMin"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Price</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={techForm.control}
                        name="priceMax"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Price</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={techForm.control}
                        name="priceUnit"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Unit</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="hour">Per Hour</SelectItem>
                                <SelectItem value="day">Per Day</SelectItem>
                                <SelectItem value="project">Per Project</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <FormField
                        control={techForm.control}
                        name="town"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Town</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={techForm.control}
                        name="district"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>District</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={techMutation.isPending}>
                      {techMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Update Full Technician Profile
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}

          {user.role === "admin" && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Admin Privileges
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  You are logged in as an administrator. You have full access to manage users, jobs, and platform settings.
                </p>
                <Button variant="outline" asChild>
                  <Link href="/admin">Go to Admin Dashboard</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}
