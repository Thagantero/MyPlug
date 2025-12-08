import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface CategoryGridProps {
  limit?: number;
  selectedCategory?: string;
  onSelect?: (categoryId: string) => void;
  compact?: boolean;
}

export function CategoryGrid({ 
  limit, 
  selectedCategory, 
  onSelect,
  compact = false 
}: CategoryGridProps) {
  const categories = limit ? CATEGORIES.slice(0, limit) : CATEGORIES;

  if (onSelect) {
    return (
      <div className={cn(
        "grid gap-3",
        compact 
          ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-6" 
          : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
      )}>
        {categories.map((category) => {
          const isSelected = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              onClick={() => onSelect(category.id)}
              className={cn(
                "flex flex-col items-center p-4 rounded-lg border transition-all",
                "hover-elevate active-elevate-2",
                isSelected 
                  ? "bg-primary/10 border-primary text-primary" 
                  : "bg-card border-card-border"
              )}
              data-testid={`button-category-${category.id}`}
            >
              <category.icon className={cn(
                "h-6 w-6 mb-2",
                isSelected ? "text-primary" : "text-muted-foreground"
              )} />
              <span className="text-sm font-medium text-center">{category.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn(
      "grid gap-3",
      compact 
        ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-6" 
        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
    )}>
      {categories.map((category) => (
        <Link 
          key={category.id} 
          href={`/search?category=${category.id}`}
          data-testid={`link-category-${category.id}`}
        >
          <Card className="flex flex-col items-center p-4 hover-elevate transition-all cursor-pointer overflow-visible">
            <category.icon className="h-6 w-6 mb-2 text-primary" />
            <span className="text-sm font-medium text-center">{category.label}</span>
            <span className="text-xs text-muted-foreground text-center mt-1 line-clamp-1">
              {category.description}
            </span>
          </Card>
        </Link>
      ))}
    </div>
  );
}
