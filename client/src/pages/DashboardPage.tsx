import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  ArrowRight
} from "lucide-react";
import type { Job, JobApplication, Review } from "@shared/schema";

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

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!user,
  });

  const { data: recentActivity, isLoading: activityLoading } = useQuery<any[]>({
    queryKey: ["/api/dashboard/activity"],
    enabled: !!user,
  });

  if (authLoading || statsLoading) {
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

  const isTechnician = user.role === "technician";
  const isCustomer = user.role === "customer";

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
                <Link href="/jobs/new">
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
              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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
              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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

              <Card className="overflow-visible">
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
          <Card className="overflow-visible">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {isCustomer && (
                <>
                  <Link href="/jobs/new">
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
                  <Link href="/jobs">
                    <Button variant="outline" className="w-full justify-between">
                      View my job posts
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
                  <Link href="/dashboard/profile/edit">
                    <Button variant="outline" className="w-full justify-between">
                      Edit my profile
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href={`/technicians/${user.id}`}>
                    <Button variant="outline" className="w-full justify-between">
                      View public profile
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-visible">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
              <CardTitle className="text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {recentActivity && recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.slice(0, 5).map((activity, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="p-2 rounded-full bg-muted">
                        {activity.type === "application" && <FileText className="h-4 w-4" />}
                        {activity.type === "review" && <Star className="h-4 w-4" />}
                        {activity.type === "job" && <Briefcase className="h-4 w-4" />}
                        {activity.type === "message" && <MessageCircle className="h-4 w-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">{activity.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatTimeAgo(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No recent activity</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {isTechnician && user.technicianProfile?.verificationStatus === "pending" && (
          <Card className="mt-6 border-yellow-500/50 bg-yellow-50 dark:bg-yellow-900/10 overflow-visible">
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-yellow-100 dark:bg-yellow-900/30">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="font-medium">Verification Pending</p>
                  <p className="text-sm text-muted-foreground">
                    Your profile is under review. You'll be notified once verified.
                  </p>
                </div>
              </div>
              <Link href="/dashboard/verification">
                <Button variant="outline" size="sm">
                  Check Status
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
