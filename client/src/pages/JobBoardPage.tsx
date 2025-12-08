import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { JobCard } from "@/components/shared/JobCard";
import { JobListSkeleton } from "@/components/shared/LoadingStates";
import { NoJobsFound } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Plus, Briefcase } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { CATEGORIES, DISTRICTS } from "@/lib/constants";
import type { JobWithCustomer } from "@shared/schema";

export default function JobBoardPage() {
  const { user, isAuthenticated } = useAuth();
  const searchParams = useSearch();
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [activeTab, setActiveTab] = useState("all");

  const { data: allJobs, isLoading: loadingAll } = useQuery<JobWithCustomer[]>({
    queryKey: ["/api/jobs", { status: "open", category, district, q: searchQuery }],
  });

  const { data: myJobs, isLoading: loadingMyJobs } = useQuery<JobWithCustomer[]>({
    queryKey: ["/api/jobs", { customerId: user?.id }],
    enabled: isAuthenticated && user?.role === "customer",
  });

  const { data: appliedJobs, isLoading: loadingApplied } = useQuery<JobWithCustomer[]>({
    queryKey: ["/api/jobs/applied"],
    enabled: isAuthenticated && user?.role === "technician",
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="font-serif text-2xl md:text-3xl font-bold">
                Job Board
              </h1>
              <p className="text-muted-foreground mt-1">
                Browse available jobs or post your own
              </p>
            </div>
            {isAuthenticated && user?.role === "customer" && (
              <Link href="/jobs/new">
                <Button data-testid="button-post-job">
                  <Plus className="h-4 w-4 mr-2" />
                  Post a Job
                </Button>
              </Link>
            )}
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search jobs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-job-search"
              />
            </div>
            <Select value={category || "all"} onValueChange={(v) => setCategory(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-job-category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={district || "all"} onValueChange={(v) => setDistrict(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-job-district">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {DISTRICTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6">
        {isAuthenticated ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList>
              <TabsTrigger value="all" data-testid="tab-all-jobs">
                All Jobs
              </TabsTrigger>
              {user?.role === "technician" && (
                <TabsTrigger value="applied" data-testid="tab-applied-jobs">
                  My Applications
                </TabsTrigger>
              )}
              {user?.role === "customer" && (
                <TabsTrigger value="my-jobs" data-testid="tab-my-jobs">
                  My Posts
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="all">
              {loadingAll ? (
                <JobListSkeleton />
              ) : allJobs && allJobs.length > 0 ? (
                <div className="space-y-4">
                  {allJobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              ) : (
                <NoJobsFound />
              )}
            </TabsContent>

            {user?.role === "technician" && (
              <TabsContent value="applied">
                {loadingApplied ? (
                  <JobListSkeleton />
                ) : appliedJobs && appliedJobs.length > 0 ? (
                  <div className="space-y-4">
                    {appliedJobs.map((job) => (
                      <JobCard key={job.id} job={job} showApplyButton={false} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-semibold text-lg mb-2">No applications yet</h3>
                    <p className="text-muted-foreground text-sm mb-4">
                      Browse available jobs and start applying to grow your business.
                    </p>
                    <Button variant="outline" onClick={() => setActiveTab("all")}>
                      Browse Jobs
                    </Button>
                  </div>
                )}
              </TabsContent>
            )}

            {user?.role === "customer" && (
              <TabsContent value="my-jobs">
                {loadingMyJobs ? (
                  <JobListSkeleton />
                ) : myJobs && myJobs.length > 0 ? (
                  <div className="space-y-4">
                    {myJobs.map((job) => (
                      <JobCard key={job.id} job={job} showApplyButton={false} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-semibold text-lg mb-2">No jobs posted yet</h3>
                    <p className="text-muted-foreground text-sm mb-4">
                      Post your first job and let skilled technicians come to you.
                    </p>
                    <Link href="/jobs/new">
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Post a Job
                      </Button>
                    </Link>
                  </div>
                )}
              </TabsContent>
            )}
          </Tabs>
        ) : (
          <>
            {loadingAll ? (
              <JobListSkeleton />
            ) : allJobs && allJobs.length > 0 ? (
              <div className="space-y-4">
                {allJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <NoJobsFound />
            )}
          </>
        )}
      </div>

      {isAuthenticated && user?.role === "customer" && (
        <Link href="/jobs/new" className="fixed bottom-6 right-6 md:hidden">
          <Button size="lg" className="rounded-full shadow-lg h-14 w-14 p-0">
            <Plus className="h-6 w-6" />
          </Button>
        </Link>
      )}
    </Layout>
  );
}
