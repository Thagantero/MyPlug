import { Link } from "wouter";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Clock, Users } from "lucide-react";
import { getCategoryInfo, formatPrice, formatTimeAgo } from "@/lib/constants";
import type { JobWithCustomer } from "@shared/schema";

interface JobCardProps {
  job: JobWithCustomer;
  showApplyButton?: boolean;
  onApply?: () => void;
}

export function JobCard({ job, showApplyButton = true, onApply }: JobCardProps) {
  const categoryInfo = getCategoryInfo(job.category);
  
  const statusColors: Record<string, string> = {
    open: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    in_progress: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    completed: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-400",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <Card 
      className="hover-elevate overflow-visible transition-all duration-200"
      data-testid={`card-job-${job.id}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {categoryInfo && (
                <Badge variant="secondary" size="sm">
                  <categoryInfo.icon className="h-3 w-3 mr-1" />
                  {categoryInfo.label}
                </Badge>
              )}
              <Badge className={statusColors[job.status]} size="sm">
                {job.status.replace("_", " ")}
              </Badge>
            </div>
            <h3 className="font-semibold text-lg leading-tight line-clamp-2">
              {job.title}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <p className="font-semibold text-primary">
              {formatPrice(job.budgetMin, job.budgetMax)}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {job.description}
        </p>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          {(job.town || job.district) && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {[job.town, job.district].filter(Boolean).join(", ")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimeAgo(job.createdAt)}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {job.applicationCount} application{job.applicationCount !== 1 ? "s" : ""}
          </span>
        </div>
      </CardContent>

      {showApplyButton && job.status === "open" && (
        <CardFooter className="pt-0">
          <div className="flex items-center gap-2 w-full">
            <Link href={`/jobs/${job.id}`} className="flex-1">
              <Button variant="outline" className="w-full" data-testid={`button-view-job-${job.id}`}>
                View Details
              </Button>
            </Link>
            {onApply && (
              <Button onClick={onApply} data-testid={`button-apply-job-${job.id}`}>
                Apply Now
              </Button>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
