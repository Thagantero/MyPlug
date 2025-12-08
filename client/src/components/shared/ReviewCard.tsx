import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StarRating } from "./StarRating";
import { formatTimeAgo } from "@/lib/constants";
import type { ReviewWithUsers } from "@shared/schema";

interface ReviewCardProps {
  review: ReviewWithUsers;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const shouldTruncate = review.comment && review.comment.length > 200;
  const displayComment = shouldTruncate && !isExpanded 
    ? review.comment?.slice(0, 200) + "..." 
    : review.comment;

  return (
    <Card className="overflow-visible" data-testid={`card-review-${review.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={review.customer.profilePhoto || undefined} alt={review.customer.fullName} />
            <AvatarFallback className="bg-muted text-muted-foreground text-sm">
              {getInitials(review.customer.fullName)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="font-medium text-sm">{review.customer.fullName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <StarRating rating={review.rating} size="sm" />
                  <span className="text-xs text-muted-foreground">
                    {formatTimeAgo(review.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {review.comment && (
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                {displayComment}
                {shouldTruncate && (
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto ml-1"
                    onClick={() => setIsExpanded(!isExpanded)}
                  >
                    {isExpanded ? "Show less" : "Read more"}
                  </Button>
                )}
              </p>
            )}

            {review.images && review.images.length > 0 && (
              <div className="flex gap-2 mt-3 flex-wrap">
                {review.images.map((image, index) => (
                  <img
                    key={index}
                    src={image}
                    alt={`Review image ${index + 1}`}
                    className="h-16 w-16 object-cover rounded-md"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
