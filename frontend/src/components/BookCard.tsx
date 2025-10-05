import { Link } from 'wouter';
import { StarRating } from './StarRating';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import type { BookWithDetails } from '@shared/schema';

interface BookCardProps {
  book: BookWithDetails;
}

export function BookCard({ book }: BookCardProps) {
  const coverUrl = `https://picsum.photos/seed/${book.id}/300/450`;

  return (
    <Link href={`/books/${book.id}`} data-testid={`card-book-${book.id}`}>
      <div>
        <Card className="h-full hover-elevate transition-shadow duration-300 overflow-hidden cursor-pointer">
          <div className="aspect-[3/4] overflow-hidden bg-muted">
            <img
              src={coverUrl}
              alt={`Cover for ${book.title}`}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </div>
          <CardContent className="p-4 space-y-2">
            <h3 className="font-serif font-semibold text-lg line-clamp-2 min-h-[3.5rem]" data-testid={`text-title-${book.id}`}>
              {book.title}
            </h3>
            <p className="text-sm text-muted-foreground" data-testid={`text-author-${book.id}`}>
              {book.author}
            </p>
            <p className="text-xs text-muted-foreground">
              {book.year} • {book.genre}
            </p>
          </CardContent>
          <CardFooter className="px-4 pb-4 pt-0 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StarRating rating={book.averageRating} size="sm" />
              <span className="text-sm font-medium" data-testid={`text-rating-${book.id}`}>
                {book.averageRating > 0 ? book.averageRating.toFixed(1) : 'No ratings'}
              </span>
            </div>
            <span className="text-xs text-muted-foreground" data-testid={`text-reviews-${book.id}`}>
              {book.reviewCount} {book.reviewCount === 1 ? 'review' : 'reviews'}
            </span>
          </CardFooter>
        </Card>
      </div>
    </Link>
  );
}
