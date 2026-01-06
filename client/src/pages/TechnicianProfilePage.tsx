import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StarRating } from "@/components/shared/StarRating";
import { ReviewCard } from "@/components/shared/ReviewCard";
import { ProfilePageSkeleton } from "@/components/shared/LoadingStates";
import { NoReviewsYet } from "@/components/shared/EmptyState";
import { useToast } from "@/hooks/use-toast";
import { 
  MapPin, 
  CheckCircle, 
  Crown, 
  Clock, 
  Briefcase,
  Phone,
  Mail,
  Calendar,
  Star,
  MessageCircle
} from "lucide-react";
import { getCategoryInfo, formatPrice } from "@/lib/constants";
import type { TechnicianWithProfile, ReviewWithUsers } from "@shared/schema";

export default function TechnicianProfilePage() {
  const params = useParams<{ id: string }>();
  const { toast } = useToast();

  const { data: technician, isLoading } = useQuery<TechnicianWithProfile>({
    queryKey: ["/api/technicians", params.id],
  });

  const { data: reviews } = useQuery<ReviewWithUsers[]>({
    queryKey: ["/api/technicians", params.id, "reviews"],
    enabled: !!params.id,
  });

  if (isLoading) {
    return (
      <Layout>
        <ProfilePageSkeleton />
      </Layout>
    );
  }

  if (!technician || !technician.technicianProfile) {
    return (
      <Layout>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Technician not found</h1>
          <p className="text-muted-foreground mb-6">
            The technician you're looking for doesn't exist or has been removed.
          </p>
          <Link href="/search">
            <Button>Browse Technicians</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const profile = technician.technicianProfile;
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

  const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews?.filter((r) => r.rating === stars).length || 0;
    const percentage = reviews?.length ? (count / reviews.length) * 100 : 0;
    return { stars, count, percentage };
  });

  return (
    <Layout>
      <div className="bg-muted/30 border-b">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="relative shrink-0">
              <Avatar className="h-28 w-28 md:h-32 md:w-32 border-4 border-background shadow-lg">
                <AvatarImage src={technician.profilePhoto || undefined} alt={technician.fullName} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {getInitials(technician.fullName)}
                </AvatarFallback>
              </Avatar>
              {isVerified ? (
                <div className="absolute -bottom-2 -right-2 bg-background rounded-full p-1 shadow">
                  <CheckCircle className="h-6 w-6 text-green-500 fill-green-500/20" />
                </div>
              ) : (
                <div className="absolute -bottom-2 -right-2 bg-background rounded-full p-1 shadow">
                  <CheckCircle className="h-6 w-6 text-gray-400 fill-gray-400/20" />
                </div>
              )}
              {profile.isPremium && (
                <div className="absolute -top-2 -right-2 bg-yellow-400 rounded-full p-1.5 shadow">
                  <Crown className="h-4 w-4 text-yellow-900" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl md:text-3xl font-bold mb-1">
                    {technician.fullName}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {categoryInfo && (
                      <Badge variant="secondary">
                        <categoryInfo.icon className="h-3 w-3 mr-1" />
                        {categoryInfo.label}
                      </Badge>
                    )}
                    {isVerified ? (
                      <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-gray-500 border-gray-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Unverified
                      </Badge>
                    )}
                    {profile.isPremium && (
                      <Badge className="bg-yellow-400 text-yellow-900 border-yellow-500">
                        <Crown className="h-3 w-3 mr-1" />
                        Pro Member
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <StarRating rating={rating} showValue reviewCount={profile.reviewCount} />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    data-testid="button-message"
                    onClick={() => {
                      toast({
                        title: "Messaging feature coming soon",
                        description: `You will be able to message ${technician.fullName} directly from here.`,
                      });
                    }}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Message
                  </Button>
                  <Button 
                    data-testid="button-contact"
                    onClick={() => {
                      if (technician.phone) {
                        window.location.href = `tel:${technician.phone}`;
                      } else {
                        toast({
                          title: "No phone number",
                          description: "This technician hasn't provided a phone number.",
                          variant: "destructive",
                        });
                      }
                    }}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Contact
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 mt-4 text-sm">
                {(profile.town || profile.district) && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    {[profile.town, profile.district].filter(Boolean).join(", ")}
                  </span>
                )}
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {profile.experience} years experience
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Briefcase className="h-4 w-4" />
                  {profile.completedJobs} jobs completed
                </span>
              </div>

              <p className="font-semibold text-primary text-lg mt-4">
                {formatPrice(profile.priceMin, profile.priceMax, profile.priceUnit)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="about" className="space-y-6">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="about" data-testid="tab-about">About</TabsTrigger>
            <TabsTrigger value="portfolio" data-testid="tab-portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="reviews" data-testid="tab-reviews">
              Reviews ({profile.reviewCount})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="about" className="space-y-6">
            {profile.bio && (
              <Card className="overflow-visible">
                <CardHeader>
                  <CardTitle className="text-lg">About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {profile.bio}
                  </p>
                </CardContent>
              </Card>
            )}

            <Card className="overflow-visible">
              <CardHeader>
                <CardTitle className="text-lg">Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile.skills?.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                  {(!profile.skills || profile.skills.length === 0) && (
                    <p className="text-muted-foreground text-sm">No skills listed</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-visible">
              <CardHeader>
                <CardTitle className="text-lg">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {technician.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{technician.email}</span>
                  </div>
                )}
                {technician.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{technician.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    Member since {new Date(technician.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="portfolio">
            {profile.portfolioImages && profile.portfolioImages.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {profile.portfolioImages.map((image, index) => (
                  <div key={index} className="aspect-square rounded-lg overflow-hidden">
                    <img
                      src={image}
                      alt={`Portfolio ${index + 1}`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No portfolio images yet</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="reviews" className="space-y-6">
            <Card className="overflow-visible">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-8">
                  <div className="text-center">
                    <p className="text-5xl font-bold text-primary">{rating.toFixed(1)}</p>
                    <StarRating rating={rating} size="lg" />
                    <p className="text-sm text-muted-foreground mt-2">
                      {profile.reviewCount} review{profile.reviewCount !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <div className="flex-1 space-y-2">
                    {ratingDistribution.map(({ stars, count, percentage }) => (
                      <div key={stars} className="flex items-center gap-3">
                        <span className="text-sm w-8">{stars}</span>
                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-yellow-500 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground w-8">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {reviews && reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            ) : (
              <NoReviewsYet />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
