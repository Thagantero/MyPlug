import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getCategoryInfo, formatPrice, formatTimeAgo } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MapPin, 
  Clock, 
  Users, 
  Briefcase,
  Send,
  Loader2,
  CheckCircle,
  Phone,
  MessageSquare,
  ChevronDown,
  Check,
  X,
  Star
} from "lucide-react";
import { useState } from "react";
import type { JobWithCustomer, JobApplicationWithDetails } from "@shared/schema";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [proposedPrice, setProposedPrice] = useState("");

  const [showNumber, setShowNumber] = useState(false);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState("");

  const { data: job, isLoading } = useQuery<JobWithCustomer>({
    queryKey: ["/api/jobs", params.id],
  });

  const { data: jobInvoices } = useQuery<any[]>({
    queryKey: ["/api/jobs", params.id, "invoices"],
    enabled: !!params.id,
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/invoices", {
        jobId: params.id,
        customerId: job?.customerId,
        amount: Number(invoiceAmount),
        description: invoiceDescription,
      });
    },
    onSuccess: () => {
      toast({ title: "Invoice sent to customer" });
      setIsInvoiceDialogOpen(false);
      setInvoiceAmount("");
      setInvoiceDescription("");
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", params.id, "invoices"] });
    },
  });

  const payInvoiceMutation = useMutation({
    mutationFn: async (invoiceId: string) => {
      return apiRequest("PATCH", `/api/invoices/${invoiceId}/status`, { status: "paid" });
    },
    onSuccess: () => {
      toast({ title: "Invoice marked as paid" });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", params.id, "invoices"] });
    },
  });

  const { data: applications } = useQuery<JobApplicationWithDetails[]>({
    queryKey: ["/api/jobs", params.id, "applications"],
    enabled: !!params.id && (user?.id === job?.customerId || user?.role === "technician"),
  });

  const hasApplied = applications?.some(app => app.technicianId === user?.id);

  const applyMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/jobs/${params.id}/apply`, {
        coverLetter,
        proposedPrice: proposedPrice ? Number(proposedPrice) : null,
      });
    },
    onSuccess: () => {
      toast({
        title: "Application submitted!",
        description: "The customer will review your application.",
      });
      setIsApplyDialogOpen(false);
      setCoverLetter("");
      setProposedPrice("");
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", params.id] });
    },
    onError: (error: any) => {
      toast({
        title: "Application failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateApplicationStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("POST", `/api/applications/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", params.id] });
      toast({ title: "Status updated" });
    },
  });

  const completeJobMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/jobs/${params.id}/status`, { status: "completed" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", params.id] });
      setIsReviewDialogOpen(true);
      toast({ title: "Job marked as completed" });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      const technicianId = applications?.find(a => a.status === "accepted")?.technicianId;
      if (!technicianId) throw new Error("No technician found");
      return apiRequest("POST", `/api/technicians/${technicianId}/reviews`, {
        rating,
        comment,
        jobId: params.id,
      });
    },
    onSuccess: () => {
      setIsReviewDialogOpen(false);
      toast({ title: "Review submitted" });
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-6 w-32 mb-8" />
          <Skeleton className="h-40 w-full" />
        </div>
      </Layout>
    );
  }

  if (!job) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-2xl font-bold mb-4">Job not found</h1>
          <p className="text-muted-foreground mb-6">
            This job posting doesn't exist or has been removed.
          </p>
          <Link href="/jobs">
            <Button>Browse Jobs</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const categoryInfoValue = job.category ? getCategoryInfo(job.category) : null;
  const isOwner = user?.id === job.customerId;
  const applicationsByAcceptedTech = applications?.find(a => a.status === "accepted");
  const isAcceptedTechnician = user?.id === applicationsByAcceptedTech?.technicianId;
  const canApply = isAuthenticated && user?.role === "technician" && (job.status === "open" || !job.status) && !hasApplied;

  const statusColors: Record<string, string> = {
    open: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    completed: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-400",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  const getInitials = (name: string) => {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const getFirstName = (name: string) => {
    return name.split(" ")[0];
  };

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/jobs" className="text-sm text-muted-foreground hover:text-foreground">
            Back to Job Board
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card className="overflow-visible">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {categoryInfoValue && (
                        <Badge variant="secondary">
                          <categoryInfoValue.icon className="h-3 w-3 mr-1" />
                          {categoryInfoValue.label}
                        </Badge>
                      )}
                      <Badge className={job.status ? statusColors[job.status] : statusColors.open}>
                        {(job.status || "open").replace("_", " ")}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl md:text-2xl">{job.title}</CardTitle>
                  </div>
                  {(isOwner || job.status === "open" || !job.status || isAcceptedTechnician) && job.status !== "completed" && (
                    <div className="flex gap-2">
                      {isOwner && job.status === "in_progress" && (
                        <Button onClick={() => completeJobMutation.mutate()} disabled={completeJobMutation.isPending}>
                          Mark as Completed
                        </Button>
                      )}
                      {isAcceptedTechnician && job.status === "in_progress" && (
                        <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline">Send Invoice</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create Invoice</DialogTitle>
                              <DialogDescription>Send an invoice to the customer for your services.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div>
                                <Label>Amount (KES)</Label>
                                <Input 
                                  type="number" 
                                  value={invoiceAmount} 
                                  onChange={(e) => setInvoiceAmount(e.target.value)}
                                  placeholder="e.g. 5000"
                                />
                              </div>
                              <div>
                                <Label>Description</Label>
                                <Textarea 
                                  value={invoiceDescription} 
                                  onChange={(e) => setInvoiceDescription(e.target.value)}
                                  placeholder="Work performed..."
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsInvoiceDialogOpen(false)}>Cancel</Button>
                              <Button onClick={() => createInvoiceMutation.mutate()} disabled={createInvoiceMutation.isPending}>
                                Send Invoice
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      )}
                      {!isOwner && !isAcceptedTechnician && canApply && (
                        <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
                          <DialogTrigger asChild>
                            <Button size="lg" data-testid="button-apply">
                              <Send className="h-4 w-4 mr-2" />
                              Apply for this job
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Apply for this job</DialogTitle>
                              <DialogDescription>
                                Send your proposal to the customer. A compelling cover letter increases your chances.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div>
                                <Label htmlFor="proposedPrice">Your Price (KES)</Label>
                                <Input
                                  id="proposedPrice"
                                  type="number"
                                  placeholder="e.g. 5000"
                                  value={proposedPrice}
                                  onChange={(e) => setProposedPrice(e.target.value)}
                                  data-testid="input-proposed-price"
                                />
                              </div>
                              <div>
                                <Label htmlFor="coverLetter">Cover Letter</Label>
                                <Textarea
                                  id="coverLetter"
                                  placeholder="Introduce yourself and explain why you're the right person for this job..."
                                  rows={5}
                                  value={coverLetter}
                                  onChange={(e) => setCoverLetter(e.target.value)}
                                  data-testid="input-cover-letter"
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsApplyDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button 
                                onClick={() => applyMutation.mutate()}
                                disabled={applyMutation.isPending}
                                data-testid="button-submit-application"
                              >
                                {applyMutation.isPending ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Submitting...
                                  </>
                                ) : (
                                  "Submit Application"
                                )}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {job.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-6 text-sm">
                  <div>
                    <p className="text-muted-foreground">Budget</p>
                    <p className="font-semibold text-primary">
                      {formatPrice(job.budgetMin, job.budgetMax)}
                    </p>
                  </div>
                  {(job.town || job.district) && (
                    <div>
                      <p className="text-muted-foreground">Location</p>
                      <p className="font-medium flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {[job.town, job.district].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">Posted</p>
                    <p className="font-medium flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {formatTimeAgo(job.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Applications</p>
                    <p className="font-medium flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {job.applicationCount}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {jobInvoices && jobInvoices.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Invoices & Receipts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {jobInvoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-semibold text-primary">KES {Number(invoice.amount).toLocaleString()}</p>
                        <p className="text-sm text-muted-foreground">{invoice.description}</p>
                        <p className="text-xs text-muted-foreground">{new Date(invoice.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={invoice.status === "paid" ? "default" : "destructive"}>
                          {invoice.status === "paid" ? "Paid (Receipt)" : "Unpaid (Invoice)"}
                        </Badge>
                        {isOwner && invoice.status === "unpaid" && (
                          <Button size="sm" onClick={() => payInvoiceMutation.mutate(invoice.id)} disabled={payInvoiceMutation.isPending}>
                            Mark as Paid
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {isOwner && applications && applications.length > 0 && (
              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle className="text-lg">Applications ({applications.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {applications.map((app) => (
                    <div key={app.id} className="flex items-start gap-4 p-4 rounded-lg border">
                      <Avatar>
                        <AvatarImage src={app.technician.profilePhoto || undefined} />
                        <AvatarFallback>{getInitials(app.technician.fullName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/technicians/${app.technician.id}`}>
                            <p className="font-medium hover:text-primary">{app.technician.fullName}</p>
                          </Link>
                          {app.proposedPrice && (
                            <p className="font-semibold text-primary">
                              KES {Number(app.proposedPrice).toLocaleString()}
                            </p>
                          )}
                        </div>
                        {app.coverLetter && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {app.coverLetter}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-xs text-muted-foreground">
                            Applied {formatTimeAgo(app.createdAt)}
                          </p>
                          {isOwner && (job.status === "open" || !job.status) && app.status === "pending" && (
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="h-7 text-red-600 border-red-200 hover:bg-red-50"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  updateApplicationStatusMutation.mutate({ id: app.id, status: "rejected" });
                                }}
                              >
                                <X className="h-3 w-3 mr-1" /> Reject
                              </Button>
                              <Button 
                                size="sm" 
                                className="h-7 bg-green-600 hover:bg-green-700"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  updateApplicationStatusMutation.mutate({ id: app.id, status: "accepted" });
                                }}
                              >
                                <Check className="h-3 w-3 mr-1" /> Accept
                              </Button>
                            </div>
                          )}
                          {app.status !== "pending" && (
                            <Badge variant={app.status === "accepted" ? "default" : "secondary"} className="h-5 capitalize">
                              {app.status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="overflow-visible">
              <CardHeader>
                <CardTitle className="text-lg">Posted by</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={job.customer.profilePhoto || undefined} />
                      <AvatarFallback>{getInitials(job.customer.fullName)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{getFirstName(job.customer.fullName)}</p>
                      <p className="text-sm text-muted-foreground">Customer</p>
                    </div>
                  </div>

                  {isAuthenticated && !isOwner && (
                    <div className="grid grid-cols-1 gap-2">
                      <Button variant="outline" className="w-full justify-start" data-testid="button-message-customer">
                        <MessageSquare className="h-4 w-4 mr-2" />
                        Message {getFirstName(job.customer.fullName)}
                      </Button>
                      
                      <div className="space-y-2">
                        {!showNumber ? (
                          <Button 
                            variant="outline" 
                            className="w-full justify-start"
                            onClick={() => setShowNumber(true)}
                            data-testid="button-show-number"
                          >
                            <Phone className="h-4 w-4 mr-2" />
                            Show Phone Number
                          </Button>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <div className="p-2 bg-muted rounded-md text-center font-mono">
                              {job.customer.phone || "No phone number provided"}
                            </div>
                            {job.customer.phone && (
                              <Button asChild className="w-full" variant="default">
                                <a href={`tel:${job.customer.phone}`}>
                                  <Phone className="h-4 w-4 mr-2" />
                                  Call Now
                                </a>
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {canApply && (
              <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full" size="lg" data-testid="button-apply">
                    <Send className="h-4 w-4 mr-2" />
                    Apply for this job
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Apply for this job</DialogTitle>
                    <DialogDescription>
                      Send your proposal to the customer. A compelling cover letter increases your chances.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="proposedPrice">Your Price (KES)</Label>
                      <Input
                        id="proposedPrice"
                        type="number"
                        placeholder="e.g. 5000"
                        value={proposedPrice}
                        onChange={(e) => setProposedPrice(e.target.value)}
                        data-testid="input-proposed-price"
                      />
                    </div>
                    <div>
                      <Label htmlFor="coverLetter">Cover Letter</Label>
                      <Textarea
                        id="coverLetter"
                        placeholder="Introduce yourself and explain why you're the right person for this job..."
                        rows={5}
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        data-testid="input-cover-letter"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsApplyDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => applyMutation.mutate()}
                      disabled={applyMutation.isPending}
                      data-testid="button-submit-application"
                    >
                      {applyMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        "Submit Application"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            {hasApplied && (
              <Card className="overflow-visible border-primary/20 bg-primary/5">
                <CardContent className="p-4 flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  <p className="text-sm font-medium">You have already applied for this job</p>
                </CardContent>
              </Card>
            )}

            {!isAuthenticated && job.status === "open" && (
              <Card className="overflow-visible">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-3">
                    Log in to apply for this job
                  </p>
                  <Link href="/login">
                    <Button className="w-full">Log in</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Technician</DialogTitle>
            <DialogDescription>
              Please rate your experience with the technician for this job.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setRating(s)}
                  className={`p-1 transition-colors ${rating >= s ? "text-yellow-500" : "text-gray-300"}`}
                >
                  <Star className="h-8 w-8 fill-current" />
                </button>
              ))}
            </div>
            <div>
              <Label htmlFor="comment">Comment</Label>
              <Textarea
                id="comment"
                placeholder="How was the service? Would you recommend this technician?"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReviewDialogOpen(false)}>
              Skip
            </Button>
            <Button onClick={() => reviewMutation.mutate()} disabled={reviewMutation.isPending}>
              Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
