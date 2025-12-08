import { type LucideIcon, Search, FileText, Users, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon = Search,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-sm mb-6">
        {description}
      </p>
      {actionLabel && (actionHref || onAction) && (
        actionHref ? (
          <Link href={actionHref}>
            <Button data-testid="button-empty-action">{actionLabel}</Button>
          </Link>
        ) : (
          <Button onClick={onAction} data-testid="button-empty-action">
            {actionLabel}
          </Button>
        )
      )}
    </div>
  );
}

export function NoTechniciansFound() {
  return (
    <EmptyState
      icon={Users}
      title="No technicians found"
      description="Try adjusting your search filters or browse all categories to find skilled professionals."
      actionLabel="Clear filters"
    />
  );
}

export function NoJobsFound() {
  return (
    <EmptyState
      icon={FileText}
      title="No jobs available"
      description="There are no job postings matching your criteria. Check back later or try different filters."
    />
  );
}

export function NoReviewsYet() {
  return (
    <EmptyState
      icon={Star}
      title="No reviews yet"
      description="Be the first to leave a review for this technician after they complete a job for you."
    />
  );
}
