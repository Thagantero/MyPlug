import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { registerSchema, type RegisterInput } from "@shared/schema";

import {
  Loader2,
  Mail,
  Lock,
  User,
  Phone,
  Users,
  Wrench,
  Eye,
  EyeOff,
  X,
  ChevronsUpDown,
} from "lucide-react";

/* ---------------------------------- */
/* Categories                          */
/* ---------------------------------- */

const CATEGORIES = [
  { id: "plumbing", label: "Plumbing" },
  { id: "electrical", label: "Electrical & Wiring" },
  { id: "carpentry", label: "Carpentry & Woodwork" },
  { id: "painting", label: "Painting & Decorating" },
  { id: "drywall", label: "Drywall & Plastering" },
  { id: "tiling", label: "Tiling (Floor & Wall)" },
  { id: "flooring", label: "Flooring" },
  { id: "hvac", label: "Air Conditioning & HVAC" },
  { id: "appliance_repair", label: "Home Appliance Repair" },
  { id: "handyman_general", label: "General Handyman Services" },
  { id: "other", label: "Other / Specialized Services" },
];

/* ---------------------------------- */
/* Component                           */
/* ---------------------------------- */

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const { register: registerUser } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<"customer" | "technician" | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  /* ---------------------------------- */
  /* Form                               */
  /* ---------------------------------- */

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      role: undefined,
      category: "",
      terms: false,
    },
  });

  const { isValid, isDirty, isSubmitting } = form.formState;
  const termsAccepted = form.watch("terms");
  const selectedCategory = form.watch("category");

  const isFormReady = isValid && isDirty && termsAccepted;

  /* ---------------------------------- */
  /* Category helpers                   */
  /* ---------------------------------- */

  const selectedCategoryLabel = useMemo(() => {
    return CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? "";
  }, [selectedCategory]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return CATEGORIES;
    return CATEGORIES.filter((c) =>
      c.label.toLowerCase().includes(categorySearch.toLowerCase())
    );
  }, [categorySearch]);

  const resetCategory = () => {
    form.setValue("category", "", { shouldValidate: true });
    setCategorySearch("");
  };

  /* ---------------------------------- */
  /* Submit                             */
  /* ---------------------------------- */

  const onSubmit = async (data: RegisterInput) => {
    if (!data.role) return;

    try {
      await registerUser({
        ...data,
        role: data.role,
        category: data.role === "technician" ? data.category : undefined,
      });

      toast({ title: "Success", description: "Account created successfully!" });
      navigate(data.role === "technician" ? "/settings" : "/dashboard");
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.message ?? "Something went wrong.",
        variant: "destructive",
      });
    }
  };

  /* ---------------------------------- */
  /* Render                             */
  /* ---------------------------------- */

  return (
    <Layout hideFooter>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">
              {step === 1 ? "Choose Your Role" : "Create Your Account"}
            </CardTitle>
            <CardDescription>
              {step === 1
                ? "Select whether you want to hire or offer services"
                : role === "customer"
                ? "Sign up as a customer"
                : "Sign up as a technician"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* STEP 1 */}
            {step === 1 && (
              <div className="grid grid-cols-2 gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setRole("customer");
                    form.setValue("role", "customer", { shouldValidate: true });
                    setStep(2);
                  }}
                  className="role-card"
                >
                  <Users className="h-8 w-8 text-orange-500 mb-2" />
                  Customer
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRole("technician");
                    form.setValue("role", "technician", { shouldValidate: true });
                    setStep(2);
                  }}
                  className="role-card"
                >
                  <Wrench className="h-8 w-8 text-orange-500 mb-2" />
                  Technician
                </button>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && role && (
              <>
                <Button
                  variant="ghost"
                  className="mb-4 px-0"
                  onClick={() => {
                    setStep(1);
                    resetCategory();
                  }}
                >
                  ← Back
                </Button>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    {/* Full Name */}
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Email */}
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Phone */}
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone *</FormLabel>
                          <FormControl>
                            <Input type="tel" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Category */}
                    {role === "technician" && (
                      <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Primary Category *</FormLabel>
                            <div className="relative">
                              <Input
                                value={categorySearch || selectedCategoryLabel}
                                placeholder="Search category..."
                                onChange={(e) => {
                                  setCategorySearch(e.target.value);
                                  field.onChange("");
                                }}
                              />
                              <button
                                type="button"
                                className="absolute right-3 top-1/2 -translate-y-1/2"
                                onClick={resetCategory}
                              >
                                {field.value ? <X /> : <ChevronsUpDown />}
                              </button>

                              {categorySearch && (
                                <div className="absolute z-50 w-full bg-white border rounded shadow max-h-56 overflow-auto">
                                  {filteredCategories.map((cat) => (
                                    <button
                                      type="button"
                                      key={cat.id}
                                      className="w-full text-left px-4 py-2 hover:bg-orange-50"
                                      onClick={() => {
                                        field.onChange(cat.id);
                                        setCategorySearch("");
                                      }}
                                    >
                                      {cat.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {/* Password */}
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password *</FormLabel>
                          <FormControl>
                            <Input
                              type={showPassword ? "text" : "password"}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Confirm Password */}
                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password *</FormLabel>
                          <FormControl>
                            <Input
                              type={showConfirm ? "text" : "password"}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Terms */}
                    <FormField
                      control={form.control}
                      name="terms"
                      render={({ field }) => (
                        <FormItem className="flex items-start space-x-3">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            />
                          </FormControl>
                          <FormLabel className="text-sm">
                            I agree to the{" "}
                            <Link href="/terms" className="text-orange-600">
                              Terms
                            </Link>{" "}
                            and{" "}
                            <Link href="/privacy" className="text-orange-600">
                              Privacy Policy
                            </Link>
                          </FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="submit"
                      className="w-full bg-orange-600 hover:bg-orange-700"
                      disabled={!isFormReady || isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  </form>
                </Form>
              </>
            )}
          </CardContent>

          <CardFooter className="justify-center text-sm">
            Already have an account?
            <Link href="/login" className="ml-1 text-orange-600 font-medium">
              Sign in
            </Link>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}
