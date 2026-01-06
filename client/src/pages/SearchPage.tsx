import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { TechnicianCard } from "@/components/shared/TechnicianCard";
import { SearchFilters, type SearchFiltersState } from "@/components/shared/SearchFilters";
import { TechnicianGridSkeleton } from "@/components/shared/LoadingStates";
import { NoTechniciansFound } from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { getCategoryInfo } from "@/lib/constants";
import type { TechnicianWithProfile } from "@shared/schema";

export default function SearchPage() {
  const searchParams = useSearch();
  const [, navigate] = useLocation();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState("rating");

  const getInitialFilters = (): SearchFiltersState => {
    const params = new URLSearchParams(searchParams);
    return {
      category: params.get("category") || undefined,
      district: params.get("district") || undefined,
      minRating: params.get("minRating") ? Number(params.get("minRating")) : undefined,
      priceMin: params.get("priceMin") ? Number(params.get("priceMin")) : undefined,
      priceMax: params.get("priceMax") ? Number(params.get("priceMax")) : undefined,
      searchQuery: params.get("q") || undefined,
    };
  };

  const [filters, setFilters] = useState<SearchFiltersState>(getInitialFilters);

  const { data: technicians, isLoading } = useQuery<TechnicianWithProfile[]>({
    queryKey: ["/api/technicians", filters, sortBy],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.category) params.set("category", filters.category);
      if (filters.district) params.set("district", filters.district);
      if (filters.minRating) params.set("minRating", String(filters.minRating));
      if (filters.priceMin) params.set("priceMin", String(filters.priceMin));
      if (filters.priceMax) params.set("priceMax", String(filters.priceMax));
      if (filters.searchQuery) params.set("q", filters.searchQuery);
      
      const res = await fetch(`/api/technicians?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch technicians");
      return res.json();
    }
  });

  const updateURL = (newFilters: SearchFiltersState) => {
    const params = new URLSearchParams();
    if (newFilters.category) params.set("category", newFilters.category);
    if (newFilters.district) params.set("district", newFilters.district);
    if (newFilters.minRating) params.set("minRating", String(newFilters.minRating));
    if (newFilters.priceMin) params.set("priceMin", String(newFilters.priceMin));
    if (newFilters.priceMax) params.set("priceMax", String(newFilters.priceMax));
    if (newFilters.searchQuery) params.set("q", newFilters.searchQuery);
    
    const queryString = params.toString();
    navigate(`/search${queryString ? `?${queryString}` : ""}`);
  };

  const handleFilterChange = (newFilters: SearchFiltersState) => {
    setFilters(newFilters);
    updateURL(newFilters);
  };

  const handleClearFilters = () => {
    const cleared: SearchFiltersState = {};
    setFilters(cleared);
    updateURL(cleared);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateURL(filters);
  };

  const activeFilterCount = Object.values(filters).filter((v) => v !== undefined && v !== "").length;

  const activeFilterBadges = [];
  if (filters.category) {
    const categoryInfo = getCategoryInfo(filters.category);
    activeFilterBadges.push({ key: "category", label: categoryInfo?.label || filters.category });
  }
  if (filters.district) {
    activeFilterBadges.push({ key: "district", label: filters.district });
  }
  if (filters.minRating) {
    activeFilterBadges.push({ key: "minRating", label: `${filters.minRating}+ stars` });
  }

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="font-serif text-2xl md:text-3xl font-bold mb-4">
            Find Technicians
          </h1>
          
          <form onSubmit={handleSearch} className="flex gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by name, skill, or keyword..."
                value={filters.searchQuery || ""}
                onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <Button type="submit" data-testid="button-search">
              Search
            </Button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-24">
              <SearchFilters
                filters={filters}
                onChange={handleFilterChange}
                onClear={handleClearFilters}
              />
            </div>
          </aside>

          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm text-muted-foreground">
                  {technicians?.length || 0} technician{technicians?.length !== 1 ? "s" : ""} found
                </p>
                {activeFilterBadges.map((badge) => (
                  <Badge key={badge.key} variant="secondary" size="sm">
                    {badge.label}
                    <button
                      onClick={() => handleFilterChange({ ...filters, [badge.key]: undefined })}
                      className="ml-1 hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger asChild className="lg:hidden">
                    <Button variant="outline" size="sm" data-testid="button-mobile-filters">
                      <SlidersHorizontal className="h-4 w-4 mr-2" />
                      Filters
                      {activeFilterCount > 0 && (
                        <Badge variant="secondary" size="sm" className="ml-2">
                          {activeFilterCount}
                        </Badge>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 overflow-y-auto">
                    <div className="mt-6">
                      <SearchFilters
                        filters={filters}
                        onChange={(newFilters) => {
                          handleFilterChange(newFilters);
                          setMobileFiltersOpen(false);
                        }}
                        onClear={() => {
                          handleClearFilters();
                          setMobileFiltersOpen(false);
                        }}
                      />
                    </div>
                  </SheetContent>
                </Sheet>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40" data-testid="select-sort">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                    <SelectItem value="reviews">Most Reviews</SelectItem>
                    <SelectItem value="price_low">Price: Low to High</SelectItem>
                    <SelectItem value="price_high">Price: High to Low</SelectItem>
                    <SelectItem value="newest">Newest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLoading ? (
              <TechnicianGridSkeleton count={8} />
            ) : technicians && technicians.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {technicians.map((tech) => (
                  <TechnicianCard key={tech.id} technician={tech} />
                ))}
              </div>
            ) : (
              <NoTechniciansFound />
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
