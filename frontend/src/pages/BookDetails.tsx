import { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Pencil, Trash2, ArrowLeft } from 'lucide-react';
import { StarRating } from '@/components/StarRating';
import { ReviewCard } from '@/components/ReviewCard';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { BookWithUser, ReviewWithUser } from '@shared/schema';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function BookDetails() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [editingReview, setEditingReview] = useState<ReviewWithUser | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { data: book, isLoading: bookLoading } = useQuery<BookWithUser & { averageRating: number; reviewCount: number }>({
    queryKey: [`/api/books/${id}`],
    enabled: !!id,
  });

  const { data: reviews = [], isLoading: reviewsLoading } = useQuery<ReviewWithUser[]>({
    queryKey: [`/api/reviews/${id}`],
    enabled: !!id,
  });

  const createReviewMutation = useMutation({
    mutationFn: (data: { rating: number; reviewText: string }) =>
      apiRequest('POST', `/api/books/${id}/reviews`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/books/${id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/reviews/${id}`] });
      setRating(0);
      setReviewText('');
      toast({ title: 'Review added successfully!' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add review',
        variant: 'destructive',
      });
    },
  });

  const updateReviewMutation = useMutation({
    mutationFn: (data: { reviewId: string; rating: number; reviewText: string }) =>
      apiRequest('PATCH', `/api/reviews/${data.reviewId}`, { rating: data.rating, reviewText: data.reviewText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/books/${id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/reviews/${id}`] });
      setEditingReview(null);
      setRating(0);
      setReviewText('');
      toast({ title: 'Review updated successfully!' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update review',
        variant: 'destructive',
      });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: string) => apiRequest('DELETE', `/api/reviews/${reviewId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/books/${id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/reviews/${id}`] });
      toast({ title: 'Review deleted successfully!' });
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: () => apiRequest('DELETE', `/api/books/${id}`, {}),
    onSuccess: () => {
      toast({ title: 'Book deleted successfully!' });
      setLocation('/');
    },
  });

  const handleSubmitReview = () => {
    if (!rating || !reviewText.trim()) {
      toast({
        title: 'Error',
        description: 'Please provide both rating and review text',
        variant: 'destructive',
      });
      return;
    }

    if (editingReview) {
      updateReviewMutation.mutate({ reviewId: editingReview.id, rating, reviewText });
    } else {
      createReviewMutation.mutate({ rating, reviewText });
    }
  };

  const handleEditReview = (review: ReviewWithUser) => {
    setEditingReview(review);
    setRating(review.rating);
    setReviewText(review.reviewText);
    window.scrollTo({ top: document.getElementById('review-form')?.offsetTop, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingReview(null);
    setRating(0);
    setReviewText('');
  };

  if (bookLoading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  if (!book) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-serif font-semibold mb-2">Book not found</h2>
          <Button onClick={() => setLocation('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  const coverUrl = `https://picsum.photos/seed/${book.id}/300/450`;
  const isOwner = user?.id === book.addedBy;
  const hasReviewed = reviews.some(r => r.userId === user?.id);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        <Button variant="ghost" onClick={() => setLocation('/')} className="mb-6" data-testid="button-back">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Books
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardContent className="p-6 space-y-6">
                <div className="aspect-[3/4] overflow-hidden rounded-lg">
                  <img
                    src={coverUrl}
                    alt={`Cover for ${book.title}`}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div>
                  <h1 className="text-3xl font-serif font-semibold mb-2" data-testid="text-book-title">{book.title}</h1>
                  <p className="text-lg text-muted-foreground mb-1" data-testid="text-book-author">{book.author}</p>
                  <p className="text-sm text-muted-foreground">
                    {book.year} • {book.genre}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <StarRating rating={book.averageRating} size="md" />
                    <span className="font-semibold text-lg" data-testid="text-average-rating">
                      {book.averageRating > 0 ? book.averageRating.toFixed(1) : 'No ratings'}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground" data-testid="text-review-count">
                    {book.reviewCount} {book.reviewCount === 1 ? 'review' : 'reviews'}
                  </p>
                </div>

                <div>
                  <h3 className="font-medium mb-2">Description</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-book-description">
                    {book.description}
                  </p>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Added by <span className="font-medium text-foreground">{book.user.name}</span>
                  </p>
                </div>

                {isOwner && (
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setLocation(`/books/${id}/edit`)}
                      data-testid="button-edit-book"
                    >
                      <Pencil className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() => setShowDeleteDialog(true)}
                      data-testid="button-delete-book"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-8">
            {isAuthenticated && !hasReviewed && (
              <Card id="review-form">
                <CardHeader>
                  <CardTitle>
                    {editingReview ? 'Edit Your Review' : 'Write a Review'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <Label className="mb-3 block">Your Rating</Label>
                    <StarRating rating={rating} onRatingChange={setRating} interactive size="lg" />
                  </div>

                  <div>
                    <Label htmlFor="reviewText" className="mb-2 block">Your Review</Label>
                    <Textarea
                      id="reviewText"
                      placeholder="Share your thoughts about this book..."
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      rows={6}
                      data-testid="input-review-text"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleSubmitReview}
                      disabled={createReviewMutation.isPending || updateReviewMutation.isPending}
                      data-testid="button-submit-review"
                    >
                      {editingReview ? 'Update Review' : 'Submit Review'}
                    </Button>
                    {editingReview && (
                      <Button variant="outline" onClick={cancelEdit} data-testid="button-cancel-edit">
                        Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <div>
              <h2 className="text-2xl font-serif font-semibold mb-6">Reviews</h2>
              {reviewsLoading ? (
                <LoadingSpinner className="py-8" />
              ) : reviews.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No reviews yet. Be the first to review this book!</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      onEdit={handleEditReview}
                      onDelete={(reviewId) => deleteReviewMutation.mutate(reviewId)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Book</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{book.title}"? This action cannot be undone and will also delete all reviews for this book.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteBookMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
