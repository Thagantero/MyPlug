import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { TechnicianCard } from "@/components/shared/TechnicianCard";
import { JobCard } from "@/components/shared/JobCard";
import { CategoryGrid } from "@/components/shared/CategoryGrid";
import { TechnicianGridSkeleton, JobListSkeleton } from "@/components/shared/LoadingStates";
import { 
  Search, 
  MapPin, 
  CheckCircle, 
  Users, 
  Briefcase, 
  Star,
  ArrowRight,
  Shield
} from "lucide-react";
import { useState } from "react";
import type { TechnicianWithProfile, JobWithCustomer } from "@shared/schema";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, navigate] = useState<(path: string) => void>(() => () => {});

  const { data: featuredTechnicians, isLoading: loadingTechnicians } = useQuery<TechnicianWithProfile[]>({
    queryKey: ["/api/technicians", { featured: true, limit: 4 }],
  });

  const { data: recentJobs, isLoading: loadingJobs } = useQuery<JobWithCustomer[]>({
    queryKey: ["/api/jobs", { status: "open", limit: 3 }],
  });

  const { data: stats } = useQuery<{ technicians: number; jobs: number; reviews: number }>({
    queryKey: ["/api/stats"],
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <Layout>
      <section className="relative bg-gradient-to-br from-primary/10 via-background to-accent/5 py-16 md:py-24">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMwMDAiIGZpbGwtb3BhY2l0eT0iMC4wMiI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Find Skilled{" "}
              <span className="text-primary">Technicians</span>
              <br />Near You
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Connect with verified plumbers, electricians, mechanics, and more. 
              Get quality work done by trusted professionals in your area.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="What service do you need?"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 text-base"
                  data-testid="input-hero-search"
                />
              </div>
              <Button type="submit" size="lg" className="h-12" data-testid="button-hero-search">
                <Search className="mr-2 h-5 w-5" />
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                Verified Professionals
              </span>
              <span className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                Honest Reviews
              </span>
              <span className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Secure Platform
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2">
              Browse by Category
            </h2>
            <p className="text-muted-foreground">
              Find the right professional for any job
            </p>
          </div>
          <CategoryGrid limit={12} />
          <div className="text-center mt-6">
            <Link href="/search">
              <Button variant="outline" data-testid="button-view-all-categories">
                View All Categories
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2">
                Featured Technicians
              </h2>
              <p className="text-muted-foreground">
                Top-rated professionals ready to help
              </p>
            </div>
            <Link href="/search" className="hidden sm:block">
              <Button variant="outline" data-testid="button-view-all-technicians">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {loadingTechnicians ? (
            <TechnicianGridSkeleton count={4} />
          ) : featuredTechnicians && featuredTechnicians.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredTechnicians.map((tech) => (
                <TechnicianCard key={tech.id} technician={tech} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Be among the first technicians to join!</p>
              <Link href="/register?role=technician" className="mt-4 inline-block">
                <Button>Join as Technician</Button>
              </Link>
            </div>
          )}

          <div className="text-center mt-6 sm:hidden">
            <Link href="/search">
              <Button variant="outline">
                View All Technicians
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2">
              How It Works
            </h2>
            <p className="text-muted-foreground">
              Find and hire professionals in three easy steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
                <Search className="h-7 w-7" />
              </div>
              <h3 className="font-semibold text-lg mb-2">1. Search</h3>
              <p className="text-muted-foreground text-sm">
                Browse categories or search for the specific service you need.
                Filter by location, rating, and price.
              </p>
            </div>

            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
                <Users className="h-7 w-7" />
              </div>
              <h3 className="font-semibold text-lg mb-2">2. Compare</h3>
              <p className="text-muted-foreground text-sm">
                Review profiles, check ratings and reviews, and compare prices
                to find the best match for your needs.
              </p>
            </div>

            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
                <CheckCircle className="h-7 w-7" />
              </div>
              <h3 className="font-semibold text-lg mb-2">3. Hire</h3>
              <p className="text-muted-foreground text-sm">
                Contact your chosen technician directly or post a job and let
                qualified professionals come to you.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2">
                Recent Job Postings
              </h2>
              <p className="text-muted-foreground">
                New opportunities for technicians
              </p>
            </div>
            <Link href="/jobs" className="hidden sm:block">
              <Button variant="outline" data-testid="button-view-all-jobs">
                View All Jobs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {loadingJobs ? (
            <JobListSkeleton count={3} />
          ) : recentJobs && recentJobs.length > 0 ? (
            <div className="space-y-4 max-w-3xl">
              {recentJobs.map((job) => (
                <JobCard key={job.id} job={job} showApplyButton={false} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No job postings yet. Be the first to post!</p>
              <Link href="/jobs/new" className="mt-4 inline-block">
                <Button>Post a Job</Button>
              </Link>
            </div>
          )}

          <div className="text-center mt-6 sm:hidden">
            <Link href="/jobs">
              <Button variant="outline">
                View All Jobs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-4xl md:text-5xl font-bold mb-2">
                {stats?.technicians || 0}+
              </p>
              <p className="text-primary-foreground/80 text-sm">
                Verified Technicians
              </p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-bold mb-2">
                {stats?.jobs || 0}+
              </p>
              <p className="text-primary-foreground/80 text-sm">
                Jobs Completed
              </p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-bold mb-2">
                {stats?.reviews || 0}+
              </p>
              <p className="text-primary-foreground/80 text-sm">
                Customer Reviews
              </p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-bold mb-2">15+</p>
              <p className="text-primary-foreground/80 text-sm">
                Service Categories
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="overflow-visible bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="p-8">
                <h3 className="font-serif text-2xl font-bold mb-4">
                  Are you a skilled professional?
                </h3>
                <p className="text-muted-foreground mb-6">
                  Join Tukusanye to connect with customers looking for your expertise.
                  Build your reputation, get reviews, and grow your business.
                </p>
                <Link href="/register?role=technician">
                  <Button size="lg" data-testid="button-join-technician">
                    Join as Technician
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="overflow-visible bg-gradient-to-br from-accent/10 to-transparent">
              <CardContent className="p-8">
                <h3 className="font-serif text-2xl font-bold mb-4">
                  Need something done?
                </h3>
                <p className="text-muted-foreground mb-6">
                  Post a job and let qualified technicians come to you. Compare quotes,
                  check reviews, and hire with confidence.
                </p>
                <Link href="/jobs/new">
                  <Button size="lg" variant="outline" data-testid="button-post-job-cta">
                    Post a Job
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </Layout>
  );
}
