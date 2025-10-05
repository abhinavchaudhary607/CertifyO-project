import { useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { insertBookSchema } from '@shared/schema';
import type { InsertBook, Book } from '@shared/schema';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function AddEditBook() {
  const { id } = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const isEditing = id && id !== 'new';

  const { data: book, isLoading } = useQuery<Book>({
    queryKey: [`/api/books/${id}`],
    enabled: !!isEditing,
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<InsertBook>({
    resolver: zodResolver(insertBookSchema),
    defaultValues: {
      title: '',
      author: '',
      description: '',
      genre: '',
      year: new Date().getFullYear(),
    },
  });

  useEffect(() => {
    if (book) {
      setValue('title', book.title);
      setValue('author', book.author);
      setValue('description', book.description);
      setValue('genre', book.genre);
      setValue('year', book.year);
    }
  }, [book, setValue]);

  const createMutation = useMutation({
    mutationFn: (data: InsertBook) => apiRequest('POST', '/api/books', data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      toast({ title: 'Book added successfully!' });
      setLocation(`/books/${result.id}`);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add book',
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: InsertBook) => apiRequest('PATCH', `/api/books/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/books'] });
      toast({ title: 'Book updated successfully!' });
      setLocation(`/books/${id}`);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update book',
        variant: 'destructive',
      });
    },
  });

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/login');
    }
  }, [isAuthenticated, setLocation]);

  const onSubmit = (data: InsertBook) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  if (isEditing && isLoading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  const selectedGenre = watch('genre');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-8">
        <Button variant="ghost" onClick={() => setLocation('/')} className="mb-6" data-testid="button-back">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-serif">
              {isEditing ? 'Edit Book' : 'Add New Book'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder="Enter book title"
                  {...register('title')}
                  data-testid="input-title"
                />
                {errors.title && (
                  <p className="text-sm text-destructive" data-testid="error-title">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="author">Author *</Label>
                <Input
                  id="author"
                  placeholder="Enter author name"
                  {...register('author')}
                  data-testid="input-author"
                />
                {errors.author && (
                  <p className="text-sm text-destructive" data-testid="error-author">{errors.author.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Write a brief description of the book..."
                  rows={6}
                  {...register('description')}
                  data-testid="input-description"
                />
                {errors.description && (
                  <p className="text-sm text-destructive" data-testid="error-description">{errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="genre">Genre *</Label>
                  <Select value={selectedGenre} onValueChange={(value) => setValue('genre', value)}>
                    <SelectTrigger data-testid="select-genre">
                      <SelectValue placeholder="Select genre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Fiction">Fiction</SelectItem>
                      <SelectItem value="Non-Fiction">Non-Fiction</SelectItem>
                      <SelectItem value="Mystery">Mystery</SelectItem>
                      <SelectItem value="Science Fiction">Science Fiction</SelectItem>
                      <SelectItem value="Fantasy">Fantasy</SelectItem>
                      <SelectItem value="Romance">Romance</SelectItem>
                      <SelectItem value="Thriller">Thriller</SelectItem>
                      <SelectItem value="Biography">Biography</SelectItem>
                      <SelectItem value="History">History</SelectItem>
                      <SelectItem value="Self-Help">Self-Help</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.genre && (
                    <p className="text-sm text-destructive" data-testid="error-genre">{errors.genre.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="year">Published Year *</Label>
                  <Input
                    id="year"
                    type="number"
                    placeholder="e.g., 2023"
                    {...register('year', { valueAsNumber: true })}
                    data-testid="input-year"
                  />
                  {errors.year && (
                    <p className="text-sm text-destructive" data-testid="error-year">{errors.year.message}</p>
                  )}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit"
                >
                  {isEditing ? 'Update Book' : 'Add Book'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation(isEditing ? `/books/${id}` : '/')}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
