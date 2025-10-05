import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { BookOpen, MessageSquare } from 'lucide-react';
import { BookCard } from '@/components/BookCard';
import { ReviewCard } from '@/components/ReviewCard';
import { LoadingSpinner, BookCardSkeleton } from '@/components/LoadingSpinner';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import type { BookWithDetails, ReviewWithUser } from '@shared/schema';

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('books');

  const { data: userBooks = [], isLoading: booksLoading } = useQuery<BookWithDetails[]>({
    queryKey: ['/api/users/me/books'],
    enabled: isAuthenticated,
  });

  const { data: userReviews = [], isLoading: reviewsLoading } = useQuery<ReviewWithUser[]>({
    queryKey: ['/api/users/me/reviews'],
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    setLocation('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        <Card className="mb-8">
          <CardContent className="p-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-2xl">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div>
                <h1 className="text-3xl font-serif font-semibold" data-testid="text-user-name">{user?.name}</h1>
                <p className="text-muted-foreground" data-testid="text-user-email">{user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mt-8 pt-6 border-t">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 text-3xl font-semibold mb-1">
                  <BookOpen className="h-6 w-6 text-primary" />
                  <span data-testid="text-books-count">{userBooks.length}</span>
                </div>
                <p className="text-sm text-muted-foreground">Books Added</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 text-3xl font-semibold mb-1">
                  <MessageSquare className="h-6 w-6 text-primary" />
                  <span data-testid="text-reviews-count">{userReviews.length}</span>
                </div>
                <p className="text-sm text-muted-foreground">Reviews Written</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="books" data-testid="tab-books">My Books</TabsTrigger>
            <TabsTrigger value="reviews" data-testid="tab-reviews">My Reviews</TabsTrigger>
          </TabsList>

          <TabsContent value="books" className="mt-6">
            {booksLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <BookCardSkeleton key={i} />
                ))}
              </div>
            ) : userBooks.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-xl font-serif font-semibold mb-2">No books added yet</h3>
                  <p className="text-muted-foreground mb-6">Start building your collection by adding books</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {userBooks.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            {reviewsLoading ? (
              <LoadingSpinner className="py-8" />
            ) : userReviews.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-xl font-serif font-semibold mb-2">No reviews written yet</h3>
                  <p className="text-muted-foreground mb-6">Share your thoughts by reviewing books</p>
                </CardContent>
              </Card>
            ) : (
              <div className="max-w-4xl space-y-4">
                {userReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
