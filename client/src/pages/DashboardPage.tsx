import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DashboardSkeleton } from "@/components/shared/LoadingStates";
import { useAuth } from "@/contexts/AuthContext";
import { formatTimeAgo, formatPrice } from "@/lib/constants";
import { 
  Briefcase, 
  Star, 
  Users, 
  MessageCircle,
  Plus,
  Eye,
  CheckCircle,
  Clock,
  TrendingUp,
  FileText,
  Settings,
  ArrowRight,
  History
} from "lucide-react";
import type { Job, JobApplicationWithDetails, ReviewWithUsers } from "@shared/schema";

interface DashboardStats {
  totalJobs?: number;
  completedJobs?: number;
  pendingApplications?: number;
  totalReviews?: number;
  averageRating?: number;
  totalViews?: number;
}

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();

  const isTechnician = user?.role === "technician";
  const isCustomer = user?.role === "customer";

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!user,
  });

  const { data: reviews } = useQuery<ReviewWithUsers[]>({ 
    queryKey: [isTechnician ? `/api/technicians/${user?.id}/reviews` : ""],
    enabled: !!isTechnician && !!user?.id
  });

  const toast = useToast().toast;

  const replyMutation = useMutation({
    mutationFn: async ({ reviewId, reply }: { reviewId: string; reply: string }) => {
      const res = await apiRequest("PATCH", `/api/reviews/${reviewId}`, { reply });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/technicians/${user?.id}/reviews`] });
      toast({ title: "Reply posted" });
    }
  });

  const { data: customerJobs, isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs/customer", user?.id],
    enabled: !!user && user.role === "customer",
  });

  const { data: technicianApplications, isLoading: appsLoading } = useQuery<JobApplicationWithDetails[]>({
    queryKey: ["/api/jobs/technician", user?.id],
    enabled: !!user && user.role === "technician",
  });

  if (authLoading || statsLoading || jobsLoading || appsLoading) {
    return (
      <Layout>
        <div className="mx-auto max-w-6xl px-4 py-8">
          <DashboardSkeleton />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in</h1>
          <p className="text-muted-foreground mb-6">
            You need to be logged in to view your dashboard.
          </p>
          <Link href="/login">
            <Button>Log in</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const getInitials = (name: string) => {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-background shadow">
                <AvatarImage src={user.profilePhoto || undefined} alt={user.fullName} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                  {getInitials(user.fullName)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="font-serif text-2xl font-bold">
                  Welcome back, {user.fullName.split(" ")[0]}!
                </h1>
                <p className="text-muted-foreground capitalize">{user.role} Dashboard</p>
              </div>
            </div>
            <div className="flex gap-2">
              {isCustomer && (
                <Link href="/post-job">
                  <Button data-testid="button-dashboard-post-job">
                    <Plus className="h-4 w-4 mr-2" />
                    Post a Job
                  </Button>
                </Link>
              )}
              {isTechnician && (
                <Link href={`/technicians/${user.id}`}>
                  <Button variant="outline" data-testid="button-view-profile">
                    <Eye className="h-4 w-4 mr-2" />
                    View Profile
                  </Button>
                </Link>
              )}
              <Link href="/settings">
                <Button variant="outline" size="icon" data-testid="button-settings">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {isTechnician && (
            <>
              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Briefcase className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.completedJobs || 0}</p>
                      <p className="text-xs text-muted-foreground">Jobs Completed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                      <Star className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.averageRating?.toFixed(1) || "0.0"}</p>
                      <p className="text-xs text-muted-foreground">Avg Rating</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                      <FileText className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.pendingApplications || 0}</p>
                      <p className="text-xs text-muted-foreground">Applications</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalViews || 0}</p>
                      <p className="text-xs text-muted-foreground">Profile Views</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {isCustomer && (
            <>
              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Briefcase className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalJobs || 0}</p>
                      <p className="text-xs text-muted-foreground">Jobs Posted</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.completedJobs || 0}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                      <Clock className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.pendingApplications || 0}</p>
                      <p className="text-xs text-muted-foreground">In Progress</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                      <Star className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats?.totalReviews || 0}</p>
                      <p className="text-xs text-muted-foreground">Reviews Given</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <Card className="overflow-visible">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
                <CardTitle className="text-lg">Job History</CardTitle>
                <History className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-4">
                {isTechnician ? (
                  technicianApplications?.length ? (
                    technicianApplications
                      .filter(app => !!app.job)
                      .map((app) => (
                        <div key={app.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                          <div className="min-w-0">
                            <Link href={`/jobs/${app.jobId}`}>
                              <p className="font-medium hover:text-primary truncate">{app.job.title}</p>
                            </Link>
                            <p className="text-xs text-muted-foreground capitalize">Status: {app.job.status.replace("_", " ")}</p>
                          </div>
                          <Badge variant={app.status === "accepted" ? "default" : "secondary"}>
                            {app.status || "pending"}
                          </Badge>
                        </div>
                      ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No job history yet</p>
                    </div>
                  )
                ) : (
                  customerJobs?.length ? (
                    customerJobs.map((job) => (
                      <div key={job.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                        <div className="min-w-0">
                          <Link href={`/jobs/${job.id}`}>
                            <p className="font-medium hover:text-primary truncate">{job.title}</p>
                          </Link>
                          <p className="text-xs text-muted-foreground capitalize">Status: {job.status?.replace("_", " ") || "open"}</p>
                        </div>
                        <Badge variant={job.status === "open" ? "default" : "secondary"} className="capitalize">
                          {(job.status || "open").replace("_", " ")}
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No job history yet</p>
                    </div>
                  )
                )}
              </CardContent>
            </Card>

            {isTechnician && reviews && reviews.length > 0 && (
              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Reviews</CardTitle>
                  <CardDescription>View and reply to customer feedback</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="p-4 rounded-lg border bg-card text-card-foreground shadow-sm">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={review.customer.profilePhoto || undefined} />
                            <AvatarFallback>{review.customer.fullName[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{review.customer.fullName}</p>
                            <div className="flex gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star key={i} className={`h-3 w-3 ${i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground"}`} />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">{formatTimeAgo(new Date(review.createdAt || ""))}</span>
                      </div>
                      <p className="text-sm mb-3">{review.comment}</p>
                      
                      {review.reply ? (
                        <div className="mt-3 p-3 rounded bg-muted/50 border-l-2 border-primary">
                          <p className="text-xs font-semibold text-primary mb-1">Your Reply:</p>
                          <p className="text-xs">{review.reply}</p>
                        </div>
                      ) : (
                        <form className="mt-3 flex gap-2" onSubmit={(e) => {
                          e.preventDefault();
                          const formData = new FormData(e.currentTarget);
                          const reply = formData.get("reply") as string;
                          if (reply) replyMutation.mutate({ reviewId: review.id, reply });
                        }}>
                          <Input name="reply" placeholder="Write a reply..." className="h-8 text-xs" />
                          <Button 
                            size="sm" 
                            type="submit" 
                            className="h-8" 
                            disabled={replyMutation.isPending}
                          >
                            {replyMutation.isPending ? "Replying..." : "Reply"}
                          </Button>
                        </form>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="overflow-visible">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                {isCustomer && (
                  <>
                    <Link href="/post-job">
                      <Button variant="outline" className="w-full justify-between">
                        Post a new job
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href="/search">
                      <Button variant="outline" className="w-full justify-between">
                        Find technicians
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                )}
                {isTechnician && (
                  <>
                    <Link href="/jobs">
                      <Button variant="outline" className="w-full justify-between">
                        Browse available jobs
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href="/settings">
                      <Button variant="outline" className="w-full justify-between">
                        Edit my profile
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
