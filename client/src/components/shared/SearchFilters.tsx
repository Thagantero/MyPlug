import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DISTRICTS, CATEGORIES } from "@/lib/constants";
import { X } from "lucide-react";
import { useState } from "react";

export interface SearchFiltersState {
  category?: string;
  district?: string;
  minRating?: number;
  priceMin?: number;
  priceMax?: number;
  searchQuery?: string;
}

interface SearchFiltersProps {
  filters: SearchFiltersState;
  onChange: (filters: SearchFiltersState) => void;
  onClear: () => void;
  showCategoryGrid?: boolean;
}

export function SearchFilters({ 
  filters, 
  onChange, 
  onClear,
  showCategoryGrid = true 
}: SearchFiltersProps) {
  const hasActiveFilters = Object.values(filters).some((v) => v !== undefined && v !== "");

  const updateFilter = <K extends keyof SearchFiltersState>(
    key: K,
    value: SearchFiltersState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  // State for search input inside category dropdown
  const [categorySearch, setCategorySearch] = useState("");

  // Filter categories by search text
  const filteredCategories = CATEGORIES.filter((cat) =>
    cat.label.toLowerCase().includes(categorySearch.toLowerCase())
  );

  return (
    <Card className="overflow-visible">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">Filters</CardTitle>
          {hasActiveFilters && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onClear}
              data-testid="button-clear-filters"
            >
              <X className="h-4 w-4 mr-1" />
              Clear all
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {showCategoryGrid && (
          <div>
            <Label htmlFor="category" className="text-sm font-medium mb-2 block">
              Category
            </Label>
            <Select
              value={filters.category || "all"}
              onValueChange={(value) => {
                updateFilter("category", value === "all" ? undefined : value);
                setCategorySearch(""); // reset search on select
              }}
            >
              <SelectTrigger id="category" data-testid="select-category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                {/* Search input inside dropdown */}
                <div className="p-2">
                  <Input
                    placeholder="Search categories..."
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    className="w-full text-sm mb-2"
                  />
                </div>
                <SelectItem value="all">All categories</SelectItem>
                {filteredCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div>
          <Label htmlFor="district" className="text-sm font-medium mb-2 block">
            Location
          </Label>
          <Select
            value={filters.district || "all"}
            onValueChange={(value) => updateFilter("district", value === "all" ? undefined : value)}
          >
            <SelectTrigger id="district" data-testid="select-district">
              <SelectValue placeholder="All locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All locations</SelectItem>
              {DISTRICTS.map((district) => (
                <SelectItem key={district} value={district}>
                  {district}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-sm font-medium mb-3 block">Minimum Rating</Label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                onClick={() => updateFilter("minRating", rating === filters.minRating ? undefined : rating)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filters.minRating === rating
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted/80"
                }`}
                data-testid={`button-rating-${rating}`}
              >
                {rating}+
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-sm font-medium mb-3 block">
            Price Range (KES)
          </Label>
          <div className="space-y-4">
            <Slider
              value={[filters.priceMin || 0, filters.priceMax || 500000]}
              min={0}
              max={500000}
              step={10000}
              onValueChange={([min, max]) => {
                updateFilter("priceMin", min > 0 ? min : undefined);
                updateFilter("priceMax", max < 500000 ? max : undefined);
              }}
              data-testid="slider-price"
            />
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="Min"
                value={filters.priceMin || ""}
                onChange={(e) => updateFilter("priceMin", e.target.value ? Number(e.target.value) : undefined)}
                className="text-sm"
                data-testid="input-price-min"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="Max"
                value={filters.priceMax || ""}
                onChange={(e) => updateFilter("priceMax", e.target.value ? Number(e.target.value) : undefined)}
                className="text-sm"
                data-testid="input-price-max"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
