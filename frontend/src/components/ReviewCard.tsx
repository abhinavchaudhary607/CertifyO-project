import { useState } from 'react';
import { format } from 'date-fns';
import { Pencil, Trash2 } from 'lucide-react';
import { StarRating } from './StarRating';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { ReviewWithUser } from '@shared/schema';
import { useAuth } from '@/contexts/AuthContext';

interface ReviewCardProps {
  review: ReviewWithUser;
  onEdit?: (review: ReviewWithUser) => void;
  onDelete?: (reviewId: string) => void;
}

export function ReviewCard({ review, onEdit, onDelete }: ReviewCardProps) {
  const { user } = useAuth();
  const [isExpanded, setIsExpanded] = useState(false);
  const isOwnReview = user?.id === review.userId;
  
  const shouldShowReadMore = review.reviewText.length > 300;
  const displayText = isExpanded || !shouldShowReadMore 
    ? review.reviewText 
    : `${review.reviewText.slice(0, 300)}...`;

  return (
    <Card data-testid={`card-review-${review.id}`}>
      <CardContent className="p-6">
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-medium flex-shrink-0">
            {review.user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          
          <div className="flex-1 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium" data-testid={`text-reviewer-${review.id}`}>
                  {review.user.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(review.createdAt), 'MMMM d, yyyy')}
                </p>
              </div>
              
              {isOwnReview && (
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit?.(review)}
                    data-testid={`button-edit-review-${review.id}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete?.(review.id)}
                    data-testid={`button-delete-review-${review.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              )}
            </div>

            <StarRating rating={review.rating} size="sm" />
            
            <div>
              <p className="text-base leading-relaxed whitespace-pre-wrap" data-testid={`text-review-${review.id}`}>
                {displayText}
              </p>
              {shouldShowReadMore && (
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-sm text-primary hover:underline mt-2"
                  data-testid={`button-read-more-${review.id}`}
                >
                  {isExpanded ? 'Read less' : 'Read more'}
                </button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
