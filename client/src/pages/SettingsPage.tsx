import { useState, useMemo, useEffect } from "react";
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
  Download,
  Filter,
  Calendar,
  BarChart2,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from "chart.js";
import Papa from "papaparse";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, ChartTooltip, Legend);

import type { User, TechnicianProfile, Job } from "@shared/schema";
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

interface ActivityLog {
  id: string;
  action: string;
  userId: string;
  timestamp: string;
  details: string;
}

const ITEMS_PER_PAGE = 20;

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [usersPage, setUsersPage] = useState(1);
  const [jobsPage, setJobsPage] = useState(1);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [userFilterRole, setUserFilterRole] = useState<string>("all");
  const [userFilterStatus, setUserFilterStatus] = useState<string>("all");
  const [userFilterDateFrom, setUserFilterDateFrom] = useState<Date | undefined>(undefined);
  const [userFilterDateTo, setUserFilterDateTo] = useState<Date | undefined>(undefined);
  const [jobsSearchQuery, setJobsSearchQuery] = useState("");
  const [sortColumn, setSortColumn] = useState<{ column: string; direction: "asc" | "desc" }>({
    column: "createdAt",
    direction: "desc",
  });

  const debouncedSetSearchQuery = useDebouncedCallback((value: string) => {
    setSearchQuery(value);
    setUsersPage(1);
  }, 500);

  const debouncedSetJobsSearchQuery = useDebouncedCallback((value: string) => {
    setJobsSearchQuery(value);
    setJobsPage(1);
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

  const {
    data: allJobs,
    isLoading: jobsLoading,
    error: jobsError,
    refetch: refetchJobs,
  } = useQuery<Job[]>({
    queryKey: ["/api/admin/jobs"],
    enabled: user?.role === "admin" && activeTab === "jobs",
  });

  const {
    data: activityLog,
    isLoading: activityLoading,
  } = useQuery<ActivityLog[]>({
    queryKey: ["/api/admin/activity-log"],
    enabled: user?.role === "admin" && activeTab === "overview",
  });

  const {
    data: userGrowthData,
    isLoading: growthLoading,
  } = useQuery<{ dates: string[]; users: number[] }>({
    queryKey: ["/api/admin/user-growth"],
    enabled: user?.role === "admin" && activeTab === "overview",
    queryFn: async () => {
      // Simulated or real API - for demo, return mock data
      return {
        dates: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        users: [100, 150, 200, 250, 300, 350],
      };
    },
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
    onError: (error: any) => {
      toast({
        title: "Action failed",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("DELETE", `/api/admin/users/${userId}`, {});
    },
    onSuccess: () => {
      toast({
        title: "User deleted",
        description: "The user has been removed from the platform.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setSelectedUsers([]);
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (userIds: string[]) => {
      return apiRequest("POST", `/api/admin/users/bulk-delete`, { userIds });
    },
    onSuccess: () => {
      toast({
        title: "Users deleted",
        description: `${selectedUsers.length} users have been removed.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setSelectedUsers([]);
    },
    onError: (error: any) => {
      toast({
        title: "Bulk delete failed",
        description: error.message || "Something went wrong.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || (user?.role === "admin" && statsLoading)) {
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

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const filteredUsers = useMemo(() => {
    let users = allUsers || [];
    if (userFilterRole !== "all") {
      users = users.filter((u) => u.role === userFilterRole);
    }
    if (userFilterStatus !== "all") {
      users = users.filter((u) => (userFilterStatus === "active" ? u.isActive : !u.isActive));
    }
    if (userFilterDateFrom) {
      users = users.filter((u) => new Date(u.createdAt) >= userFilterDateFrom);
    }
    if (userFilterDateTo) {
      users = users.filter((u) => new Date(u.createdAt) <= userFilterDateTo);
    }
    if (searchQuery) {
      users = users.filter((u) =>
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return users;
  }, [allUsers, userFilterRole, userFilterStatus, userFilterDateFrom, userFilterDateTo, searchQuery]);

  const sortedFilteredUsers = useMemo(() => {
    return [...filteredUsers].sort((a, b) => {
      let valA = a[sortColumn.column as keyof User];
      let valB = b[sortColumn.column as keyof User];
      if (sortColumn.column === "createdAt") {
        valA = new Date(valA as string);
        valB = new Date(valB as string);
      }
      if (valA < valB) return sortColumn.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortColumn.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredUsers, sortColumn]);

  const paginatedUsers = sortedFilteredUsers.slice((usersPage - 1) * ITEMS_PER_PAGE, usersPage * ITEMS_PER_PAGE);
  const totalUserPages = Math.ceil(sortedFilteredUsers.length / ITEMS_PER_PAGE);

  const filteredJobs = useMemo(() => {
    let jobs = allJobs || [];
    if (jobsSearchQuery) {
      jobs = jobs.filter((j) =>
        j.title.toLowerCase().includes(jobsSearchQuery.toLowerCase()) ||
        getCategoryInfo(j.category)?.label.toLowerCase().includes(jobsSearchQuery.toLowerCase())
      );
    }
    return jobs;
  }, [allJobs, jobsSearchQuery]);

  const sortedFilteredJobs = useMemo(() => {
    return [...filteredJobs].sort((a, b) => {
      let valA = a[sortColumn.column as keyof Job];
      let valB = b[sortColumn.column as keyof Job];
      if (sortColumn.column === "createdAt") {
        valA = new Date(valA as string);
        valB = new Date(valB as string);
      } else if (sortColumn.column === "applicationCount") {
        valA = valA as number;
        valB = valB as number;
      }
      if (valA < valB) return sortColumn.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortColumn.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredJobs, sortColumn]);

  const paginatedJobs = sortedFilteredJobs.slice((jobsPage - 1) * ITEMS_PER_PAGE, jobsPage * ITEMS_PER_PAGE);
  const totalJobPages = Math.ceil(sortedFilteredJobs.length / ITEMS_PER_PAGE);

  const handleSort = (column: string) => {
    setSortColumn((prev) => ({
      column,
      direction: prev.column === column && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const toggleSelectUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const toggleSelectAllUsers = () => {
    if (selectedUsers.length === paginatedUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(paginatedUsers.map((u) => u.id));
    }
  };

  const exportToCSV = (data: any[], filename: string) => {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  };

  const exportUsersCSV = () => {
    const csvData = filteredUsers.map((u) => ({
      ID: u.id,
      Name: u.fullName,
      Email: u.email,
      Role: u.role,
      Status: u.isActive ? "Active" : "Inactive",
      Joined: formatTimeAgo(u.createdAt),
    }));
    exportToCSV(csvData, "users.csv");
  };

  const exportJobsCSV = () => {
    const csvData = filteredJobs.map((j) => ({
      ID: j.id,
      Title: j.title,
      Category: getCategoryInfo(j.category)?.label,
      Status: j.status.replace("_", " "),
      Applications: j.applicationCount || 0,
      Posted: formatTimeAgo(j.createdAt),
    }));
    exportToCSV(csvData, "jobs.csv");
  };

  const userGrowthChartData = {
    labels: userGrowthData?.dates || [],
    datasets: [
      {
        label: "New Users",
        data: userGrowthData?.users || [],
        borderColor: "rgb(75, 192, 192)",
        tension: 0.1,
      },
    ],
  };

  const TableSkeletonRow = () => (
    <TableRow>
      {[...Array(6)].map((_, i) => (
        <TableCell key={i}>
          <Skeleton className="h-10 w-full" />
        </TableCell>
      ))}
    </TableRow>
  );

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="font-serif text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-muted-foreground">Manage users, verifications, jobs, and platform analytics</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => queryClient.invalidateQueries()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh All
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="overflow-visible">
                  <CardContent className="p-4 text-center">
                    <Users className="h-6 w-6 mx-auto mb-2 text-primary" />
                    <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
                    <p className="text-xs text-muted-foreground">Total Users</p>
                  </CardContent>
                </Card>
              </TooltipTrigger>
              <TooltipContent>Total registered users</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {/* Similar for other stats cards */}
          {/* ... */}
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
            <TabsTrigger value="jobs">Jobs</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle>User Growth</CardTitle>
                </CardHeader>
                <CardContent>
                  {growthLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : (
                    <Line data={userGrowthChartData} options={{ responsive: true }} />
                  )}
                </CardContent>
              </Card>

              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  {activityLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : activityLog && activityLog.length > 0 ? (
                    <ul className="space-y-4">
                      {activityLog.map((log) => (
                        <li key={log.id} className="flex items-center gap-3 text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{log.action}</span>
                          <span className="text-muted-foreground">by user {log.userId}</span>
                          <span className="ml-auto text-muted-foreground">
                            {formatTimeAgo(log.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      No recent activity
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Pending verifications section as before */}
              {/* ... */}
            </div>
          </TabsContent>

          {/* Verifications tab as before */}
          {/* ... */}

          <TabsContent value="users">
            <Card className="overflow-visible">
              <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
                <CardTitle>All Users</CardTitle>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => debouncedSetSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    {searchQuery && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-1/2 -translate-y-1/2"
                        onClick={() => setSearchQuery("")}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline">
                        <Filter className="h-4 w-4 mr-2" />
                        Filters
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80">
                      <div className="space-y-4">
                        <div>
                          <Label>Role</Label>
                          <Select value={userFilterRole} onValueChange={setUserFilterRole}>
                            <SelectTrigger>
                              <SelectValue placeholder="All roles" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="technician">Technician</SelectItem>
                              <SelectItem value="customer">Customer</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select value={userFilterStatus} onValueChange={setUserFilterStatus}>
                            <SelectTrigger>
                              <SelectValue placeholder="All statuses" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Joined From</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                  <Calendar className="mr-2 h-4 w-4" />
                                  {userFilterDateFrom ? format(userFilterDateFrom, "PPP") : <span>Pick date</span>}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent>
                                <CalendarComponent
                                  mode="single"
                                  selected={userFilterDateFrom}
                                  onSelect={setUserFilterDateFrom}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          <div>
                            <Label>Joined To</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                  <Calendar className="mr-2 h-4 w-4" />
                                  {userFilterDateTo ? format(userFilterDateTo, "PPP") : <span>Pick date</span>}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent>
                                <CalendarComponent
                                  mode="single"
                                  selected={userFilterDateTo}
                                  onSelect={setUserFilterDateTo}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Button variant="outline" onClick={exportUsersCSV}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  {selectedUsers.length > 0 && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Selected ({selectedUsers.length})
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirm Bulk Delete</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete {selectedUsers.length} selected users? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => bulkDeleteMutation.mutate(selectedUsers)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {usersLoading ? (
                  <Table>
                    <TableBody>
                      {[...Array(ITEMS_PER_PAGE)].map((_, i) => <TableSkeletonRow key={i} />)}
                    </TableBody>
                  </Table>
                ) : paginatedUsers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={selectedUsers.length === paginatedUsers.length && paginatedUsers.length > 0}
                            onCheckedChange={toggleSelectAllUsers}
                          />
                        </TableHead>
                        <TableHead onClick={() => handleSort("fullName")} className="cursor-pointer">
                          User {sortColumn.column === "fullName" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead onClick={() => handleSort("role")} className="cursor-pointer">
                          Role {sortColumn.column === "role" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead onClick={() => handleSort("isActive")} className="cursor-pointer">
                          Status {sortColumn.column === "isActive" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead onClick={() => handleSort("createdAt")} className="cursor-pointer">
                          Joined {sortColumn.column === "createdAt" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedUsers.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedUsers.includes(u.id)}
                              onCheckedChange={() => toggleSelectUser(u.id)}
                            />
                          </TableCell>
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
                          <TableCell>{formatTimeAgo(u.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="text-red-600"
                                  disabled={u.role === "admin" || u.id === user?.id}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete User</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete {u.fullName}? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => deleteUserMutation.mutate(u.id)} className="bg-red-600">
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
                  <p className="text-center py-8 text-muted-foreground">No users found</p>
                )}

                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Showing {paginatedUsers.length} of {sortedFilteredUsers.length} users
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={usersPage === 1}
                      onClick={() => setUsersPage(usersPage - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={usersPage === totalUserPages}
                      onClick={() => setUsersPage(usersPage + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="jobs">
            <Card className="overflow-visible">
              <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap">
                <CardTitle>All Jobs</CardTitle>
                <div className="flex items-center gap-3">
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search jobs..."
                      value={jobsSearchQuery}
                      onChange={(e) => debouncedSetJobsSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                    {jobsSearchQuery && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-1/2 -translate-y-1/2"
                        onClick={() => setJobsSearchQuery("")}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Button variant="outline" onClick={exportJobsCSV}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {jobsLoading ? (
                  <Table>
                    <TableBody>
                      {[...Array(ITEMS_PER_PAGE)].map((_, i) => <TableSkeletonRow key={i} />)}
                    </TableBody>
                  </Table>
                ) : paginatedJobs.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead onClick={() => handleSort("title")} className="cursor-pointer">
                          Title {sortColumn.column === "title" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead onClick={() => handleSort("status")} className="cursor-pointer">
                          Status {sortColumn.column === "status" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead onClick={() => handleSort("applicationCount")} className="cursor-pointer">
                          Applications {sortColumn.column === "applicationCount" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                        <TableHead onClick={() => handleSort("createdAt")} className="cursor-pointer">
                          Posted {sortColumn.column === "createdAt" && (sortColumn.direction === "asc" ? "↑" : "↓")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedJobs.map((job) => (
                        <TableRow key={job.id}>
                          <TableCell>
                            <Link href={`/jobs/${job.id}`} className="font-medium hover:text-primary">
                              {job.title}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {getCategoryInfo(job.category)?.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {job.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>{job.applicationCount || 0}</TableCell>
                          <TableCell>{formatTimeAgo(job.createdAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">No jobs found</p>
                )}

                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Showing {paginatedJobs.length} of {sortedFilteredJobs.length} jobs
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={jobsPage === 1}
                      onClick={() => setJobsPage(jobsPage - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={jobsPage === totalJobPages}
                      onClick={() => setJobsPage(jobsPage + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}