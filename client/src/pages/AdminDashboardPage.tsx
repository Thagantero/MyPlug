import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatTimeAgo, getCategoryInfo } from "@/lib/constants";
import { DashboardSkeleton } from "@/components/shared/LoadingStates";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  Briefcase,
  Star,
  Shield,
  CheckCircle,
  XCircle,
  Search,
  Eye,
  Trash2,
  Clock,
  TrendingUp,
  UserCheck,
  AlertCircle,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { User, TechnicianProfile, Job, TechnicianWithProfile } from "@shared/schema";
import { useDebouncedCallback } from "use-debounce";

interface AdminStats {
  totalUsers: number;
  totalTechnicians: number;
  totalCustomers: number;
  totalJobs: number;
  pendingVerifications: number;
  totalReviews: number;
}

interface PendingVerification {
  user: User;
  profile: TechnicianProfile;
}

const ITEMS_PER_PAGE = 10;

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [usersPage, setUsersPage] = useState(1);
  const [jobsPage, setJobsPage] = useState(1);

  const debouncedSetSearchQuery = useDebouncedCallback((value: string) => {
    setSearchQuery(value);
    setUsersPage(1);
  }, 500);

  const {
    data: stats,
    isLoading: statsLoading,
    error: statsError,
    refetch: refetchStats,
  } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
    enabled: user?.role === "admin",
  });

  const {
    data: pendingVerifications,
    isLoading: verificationsLoading,
    error: verificationsError,
  } = useQuery<PendingVerification[]>({
    queryKey: ["/api/admin/verifications/pending"],
    enabled: user?.role === "admin",
  });

  const {
    data: allUsers,
    isLoading: usersLoading,
    error: usersError,
    refetch: refetchUsers,
  } = useQuery<User[]>({
    queryKey: ["/api/admin/users", searchQuery],
    enabled: user?.role === "admin" && activeTab === "users",
  });

  const { data: allTechnicians, isLoading: techniciansLoading } = useQuery<TechnicianWithProfile[]>({
    queryKey: ["/api/admin/technicians"],
    enabled: user?.role === "admin",
  });

  const {
    data: allJobs,
    isLoading: jobsLoading,
    error: jobsError,
    refetch: refetchJobs,
  } = useQuery<Job[]>({
    queryKey: ["/api/admin/jobs"],
    enabled: user?.role === "admin" && activeTab === "jobs",
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "approved" | "rejected" }) => {
      return apiRequest("POST", `/api/admin/verifications/${id}`, { status });
    },
    onSuccess: (_, { status }) => {
      toast({
        title: status === "approved" ? "Technician Approved" : "Verification Rejected",
        description: `The verification request has been ${status}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/verifications/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: () => {
      toast({
        title: "Action failed",
        description: "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("DELETE", `/api/admin/users/${userId}`, {});
    },
    onSuccess: () => {
      toast({ title: "User deleted", description: "The user has been removed." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: () => {
      toast({ title: "Delete failed", variant: "destructive" });
    },
  });

  const updateBadgeMutation = useMutation({
    mutationFn: async ({ id, isPremium, verificationStatus }: { id: string; isPremium?: boolean; verificationStatus?: string }) => {
      return apiRequest("POST", `/api/admin/technicians/${id}/badge`, { isPremium, verificationStatus });
    },
    onSuccess: () => {
      toast({ title: "Badge updated", description: "Technician status has been updated." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/technicians"] });
    },
    onError: () => {
      toast({ title: "Update failed", variant: "destructive" });
    },
  });

  if (authLoading || (user?.role === "admin" && statsLoading && !stats)) {
    return (
      <Layout>
        <div className="mx-auto max-w-7xl px-4 py-8">
          <DashboardSkeleton />
        </div>
      </Layout>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <Shield className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have permission to access the admin dashboard.
          </p>
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  if (statsError || verificationsError || usersError || jobsError) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <AlertCircle className="h-16 w-16 mx-auto mb-4 text-destructive" />
          <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
          <p className="text-muted-foreground">
            Unable to load dashboard data. Please try again later.
          </p>
        </div>
      </Layout>
    );
  }

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const paginatedUsers = allUsers?.slice(
    (usersPage - 1) * ITEMS_PER_PAGE,
    usersPage * ITEMS_PER_PAGE
  );
  const totalUserPages = Math.ceil((allUsers?.length || 0) / ITEMS_PER_PAGE);

  const paginatedJobs = allJobs?.slice(
    (jobsPage - 1) * ITEMS_PER_PAGE,
    jobsPage * ITEMS_PER_PAGE
  );
  const totalJobPages = Math.ceil((allJobs?.length || 0) / ITEMS_PER_PAGE);

  const TableSkeletonRow = () => (
    <TableRow>
      {[...Array(5)].map((_, i) => (
        <TableCell key={i}>
          <Skeleton className="h-10 w-full" />
        </TableCell>
      ))}
    </TableRow>
  );

  const StatsCard = ({
    icon: Icon,
    title,
    value,
    tooltip,
    color = "text-primary",
  }: {
    icon: any;
    title: string;
    value: number;
    tooltip: string;
    color?: string;
  }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className="cursor-pointer hover:shadow-md transition-shadow">
            <CardContent className="p-4 text-center">
              <Icon className={`h-6 w-6 mx-auto mb-2 ${color}`} />
              {statsLoading ? (
                <Skeleton className="h-8 w-20 mx-auto my-2" />
              ) : (
                <p className="text-2xl font-bold">{value}</p>
              )}
              <p className="text-xs text-muted-foreground">{title}</p>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="font-serif text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-muted-foreground">
                  Manage users, verifications, and platform activity
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => queryClient.invalidateQueries()}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh All
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <StatsCard
            icon={Users}
            title="Total Users"
            value={stats?.totalUsers || 0}
            tooltip="All registered users on the platform"
          />
          <StatsCard
            icon={TrendingUp}
            title="Technicians"
            value={stats?.totalTechnicians || 0}
            tooltip="Verified service providers"
            color="text-green-600"
          />
          <StatsCard
            icon={UserCheck}
            title="Customers"
            value={stats?.totalCustomers || 0}
            tooltip="Users who post jobs"
            color="text-blue-600"
          />
          <StatsCard
            icon={Briefcase}
            title="Jobs Posted"
            value={stats?.totalJobs || 0}
            tooltip="Total jobs (active + completed)"
            color="text-purple-600"
          />
          <StatsCard
            icon={Clock}
            title="Pending Verif."
            value={stats?.pendingVerifications || 0}
            tooltip="Technicians awaiting verification"
            color="text-yellow-600"
          />
          <StatsCard
            icon={Star}
            title="Reviews"
            value={stats?.totalReviews || 0}
            tooltip="Total customer reviews"
            color="text-yellow-500"
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="verifications">
              Verifications
              {stats?.pendingVerifications ? (
                <Badge variant="destructive" className="ml-2">
                  {stats.pendingVerifications}
                </Badge>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="technicians">Technicians</TabsTrigger>
            <TabsTrigger value="jobs">Jobs</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Recent Pending Verifications</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab("verifications")}>
                    View All →
                  </Button>
                </CardHeader>
                <CardContent>
                  {verificationsLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div>
                              <Skeleton className="h-4 w-32 mb-2" />
                              <Skeleton className="h-3 w-24" />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Skeleton className="h-8 w-8" />
                            <Skeleton className="h-8 w-8" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : pendingVerifications && pendingVerifications.length > 0 ? (
                    <div className="space-y-4">
                      {pendingVerifications.slice(0, 5).map(({ user, profile }) => (
                        <div key={profile.id} className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={user.profilePhoto || undefined} />
                              <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{user.fullName}</p>
                              <p className="text-xs text-muted-foreground">
                                {getCategoryInfo(profile.category)?.label}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-green-600"
                              onClick={() => verifyMutation.mutate({ id: profile.id, status: "approved" })}
                              disabled={verifyMutation.isPending}
                              aria-label="Approve verification"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-red-600"
                              onClick={() => verifyMutation.mutate({ id: profile.id, status: "rejected" })}
                              disabled={verifyMutation.isPending}
                              aria-label="Reject verification"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No pending verifications</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Platform Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-muted-foreground">
                    <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Real-time activity log coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="verifications">
            <Card>
              <CardHeader>
                <CardTitle>Verification Queue</CardTitle>
              </CardHeader>
              <CardContent>
                {verificationsLoading ? (
                  <Table>
                    <TableBody>
                      {[...Array(8)].map((_, i) => (
                        <TableSkeletonRow key={i} />
                      ))}
                    </TableBody>
                  </Table>
                ) : pendingVerifications && pendingVerifications.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Technician</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Submitted</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingVerifications.map(({ user, profile }) => (
                          <TableRow key={profile.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={user.profilePhoto || undefined} />
                                  <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{user.fullName}</p>
                                  <p className="text-xs text-muted-foreground">{user.email}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {getCategoryInfo(profile.category)?.label || "Unknown"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {[profile.town, profile.district].filter(Boolean).join(", ") || "-"}
                            </TableCell>
                            <TableCell>{formatTimeAgo(profile.createdAt || new Date())}</TableCell>
                            <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                                <Link href={`/technicians/${user?.id || ""}`}>
                                  <Button size="sm" variant="ghost" aria-label="View profile">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-green-600"
                                  onClick={() => verifyMutation.mutate({ id: profile.id, status: "approved" })}
                                  disabled={verifyMutation.isPending}
                                  aria-label="Approve"
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-600"
                                  onClick={() => verifyMutation.mutate({ id: profile.id, status: "rejected" })}
                                  disabled={verifyMutation.isPending}
                                  aria-label="Reject"
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>All verifications are up to date!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <CardTitle>All Users</CardTitle>
                <div className="flex items-center gap-3">
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email..."
                      value={searchQuery}
                      onChange={(e) => debouncedSetSearchQuery(e.target.value)}
                      className="pl-9"
                      aria-label="Search users"
                    />
                    {searchQuery && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
                        onClick={() => {
                          setSearchQuery("");
                          debouncedSetSearchQuery("");
                        }}
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => refetchUsers()}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  {usersLoading ? (
                    <Table>
                      <TableBody>
                        {[...Array(8)].map((_, i) => (
                          <TableSkeletonRow key={i} />
                        ))}
                      </TableBody>
                    </Table>
                  ) : allUsers && allUsers.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedUsers?.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={u.profilePhoto || undefined} />
                                  <AvatarFallback>{getInitials(u.fullName)}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{u.fullName}</p>
                                  <p className="text-xs text-muted-foreground">{u.email}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">
                                {u.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={u.isActive ? "default" : "secondary"}>
                                {u.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>{formatTimeAgo(new Date(u.createdAt || Date.now()))}</TableCell>
                            <TableCell className="text-right">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-600"
                                    disabled={u.role === "admin" || u.id === user?.id}
                                    aria-label={`Delete user ${u.fullName}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete User</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete <strong>{u.fullName}</strong>? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteUserMutation.mutate(u.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>
                        {searchQuery
                          ? "No users found matching your search."
                          : "No users found"}
                      </p>
                    </div>
                  )}
                </div>

                {allUsers && allUsers.length > 0 && totalUserPages > 1 && (
                  <div className="flex items-center justify-between mt-8">
                    <p className="text-sm text-muted-foreground">
                      Showing {(usersPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                      {Math.min(usersPage * ITEMS_PER_PAGE, allUsers.length)} of{" "}
                      {allUsers.length} users
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={usersPage === 1}
                        onClick={() => setUsersPage((p) => p - 1)}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={usersPage === totalUserPages}
                        onClick={() => setUsersPage((p) => p + 1)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="technicians">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Technicians</CardTitle>
                <Button variant="outline" size="sm" onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/technicians"] })}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  {techniciansLoading ? (
                    <Table>
                      <TableBody>
                        {[...Array(5)].map((_, i) => (
                          <TableSkeletonRow key={i} />
                        ))}
                      </TableBody>
                    </Table>
                  ) : allTechnicians && allTechnicians.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Verification</TableHead>
                          <TableHead>Premium</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allTechnicians.map((tech) => (
                          <TableRow key={tech.id}>
                            <TableCell className="font-medium">{tech.fullName}</TableCell>
                            <TableCell className="capitalize">{tech.technicianProfile?.category || "Other"}</TableCell>
                            <TableCell>
                              <Select 
                                value={tech.technicianProfile?.verificationStatus || "pending"} 
                                onValueChange={(val) => updateBadgeMutation.mutate({ id: tech.technicianProfile?.id || "", verificationStatus: val })}
                              >
                                <SelectTrigger className="w-32 h-8">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="approved">Verified</SelectItem>
                                  <SelectItem value="rejected">Rejected</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant={tech.technicianProfile?.isPremium ? "default" : "outline"}
                                className={tech.technicianProfile?.isPremium ? "bg-yellow-500 hover:bg-yellow-600 h-8" : "h-8"}
                                onClick={() => updateBadgeMutation.mutate({ id: tech.technicianProfile?.id || "", isPremium: !tech.technicianProfile?.isPremium })}
                              >
                                {tech.technicianProfile?.isPremium ? "Premium" : "Standard"}
                              </Button>
                            </TableCell>
                            <TableCell className="text-right">
                              <Link href={`/technicians/${tech.id}`}>
                                <Button size="sm" variant="ghost">View</Button>
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <p>No technicians found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="jobs">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>All Jobs</CardTitle>
                <Button variant="outline" size="sm" onClick={() => refetchJobs()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  {jobsLoading ? (
                    <Table>
                      <TableBody>
                        {[...Array(8)].map((_, i) => (
                          <TableSkeletonRow key={i} />
                        ))}
                      </TableBody>
                    </Table>
                  ) : allJobs && allJobs.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Applications</TableHead>
                          <TableHead>Posted</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedJobs?.map((job) => (
                          <TableRow key={job.id}>
                            <TableCell>
                              <Link
                                href={`/jobs/${job.id}`}
                                className="font-medium hover:text-primary transition-colors"
                              >
                                {job.title}
                              </Link>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {getCategoryInfo(job.category)?.label || "Unknown"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={(job.status || "open") === "open" ? "secondary" : "default"} className="capitalize">
                                {(job.status || "open").replace("_", " ")}
                              </Badge>
                            </TableCell>
                            <TableCell>{job.applicationCount || 0}</TableCell>
                            <TableCell>{formatTimeAgo(new Date(job.createdAt || Date.now()))}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No jobs found</p>
                    </div>
                  )}
                </div>

                {allJobs && allJobs.length > 0 && totalJobPages > 1 && (
                  <div className="flex items-center justify-between mt-8">
                    <p className="text-sm text-muted-foreground">
                      Showing {(jobsPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                      {Math.min(jobsPage * ITEMS_PER_PAGE, allJobs.length)} of{" "}
                      {allJobs.length} jobs
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={jobsPage === 1}
                        onClick={() => setJobsPage((p) => p - 1)}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={jobsPage === totalJobPages}
                        onClick={() => setJobsPage((p) => p + 1)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}