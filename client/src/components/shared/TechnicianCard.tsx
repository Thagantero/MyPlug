import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "./StarRating";
import { MapPin, CheckCircle, Crown } from "lucide-react";
import { getCategoryInfo, formatPrice } from "@/lib/constants";
import type { TechnicianWithProfile } from "@shared/schema";

interface TechnicianCardProps {
  technician: TechnicianWithProfile;
}

export function TechnicianCard({ technician }: TechnicianCardProps) {
  const profile = technician.technicianProfile;
  if (!profile) return null;

  const categoryInfo = getCategoryInfo(profile.category);
  const rating = profile.totalRating ? parseFloat(profile.totalRating) : 0;
  const isVerified = profile.verificationStatus === "approved";

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card 
      className="group hover-elevate overflow-visible transition-all duration-200"
      data-testid={`card-technician-${technician.id}`}
    >
      <CardContent className="p-4">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3">
            <Avatar className="h-20 w-20 border-2 border-background shadow-sm">
              <AvatarImage src={technician.profilePhoto || undefined} alt={technician.fullName} />
              <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                {getInitials(technician.fullName)}
              </AvatarFallback>
            </Avatar>
            {isVerified ? (
              <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5">
                <CheckCircle className="h-5 w-5 text-green-500 fill-green-500/20" />
              </div>
            ) : (
              <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5">
                <CheckCircle className="h-5 w-5 text-gray-400 fill-gray-400/20" />
              </div>
            )}
            {profile.isPremium && (
              <div className="absolute -top-1 -right-1 bg-yellow-400 rounded-full p-1 shadow-sm">
                <Crown className="h-3 w-3 text-yellow-900" />
              </div>
            )}
          </div>

          <h3 className="font-semibold text-base truncate w-full">
            {technician.fullName}
          </h3>

          <div className="flex items-center justify-center mt-1">
            <StarRating rating={rating} size="sm" showValue reviewCount={profile.reviewCount} />
          </div>

          <div className="flex flex-wrap justify-center gap-1 mt-3">
            {categoryInfo && (
              <Badge variant="secondary" size="sm">
                <categoryInfo.icon className="h-3 w-3 mr-1" />
                {categoryInfo.label}
              </Badge>
            )}
            {profile.skills?.slice(0, 2).map((skill) => (
              <Badge key={skill} variant="outline" size="sm">
                {skill}
              </Badge>
            ))}
          </div>

          <p className="text-sm font-semibold text-primary mt-3">
            {formatPrice(profile.priceMin, profile.priceMax, profile.priceUnit)}
          </p>

          {(profile.town || profile.district) && (
            <p className="flex items-center justify-center text-xs text-muted-foreground mt-2">
              <MapPin className="h-3 w-3 mr-1" />
              {[profile.town, profile.district].filter(Boolean).join(", ")}
            </p>
          )}

          <Link href={`/technicians/${technician.id}`} className="w-full mt-4">
            <Button variant="outline" className="w-full" data-testid={`button-view-profile-${technician.id}`}>
              View Profile
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
