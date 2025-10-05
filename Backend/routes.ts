import type { Express } from "express";
import { createServer, type Server } from "http";
import bcrypt from 'bcryptjs';
import { UserModel } from './models/User';
import { BookModel } from './models/Book';
import { ReviewModel } from './models/Review';
import { authenticateToken, generateToken, type AuthRequest } from './middleware/auth';
import { connectDB } from './db';

export async function registerRoutes(app: Express): Promise<Server> {
  await connectDB();

  app.post('/api/auth/signup', async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }

      const existingUser = await UserModel.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await UserModel.create({
        name,
        email,
        password: hashedPassword,
      });

      const token = generateToken(user._id.toString());
      const userResponse = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      };

      res.status(201).json({ token, user: userResponse });
    } catch (error: any) {
      console.error('Signup error:', error);
      res.status(500).json({ message: 'Server error during signup' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const user = await UserModel.findOne({ email });
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const token = generateToken(user._id.toString());
      const userResponse = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      };

      res.json({ token, user: userResponse });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Server error during login' });
    }
  });

  app.get('/api/books', async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = 5;
      const search = (req.query.search as string) || '';
      const genre = (req.query.genre as string) || 'all';

      const query: any = {};
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { author: { $regex: search, $options: 'i' } },
        ];
      }
      if (genre && genre !== 'all') {
        query.genre = genre;
      }

      const total = await BookModel.countDocuments(query);
      const books = await BookModel.find(query)
        .populate('addedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const booksWithDetails = await Promise.all(
        books.map(async (book) => {
          const reviews = await ReviewModel.find({ bookId: book._id });
          const averageRating = reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : 0;

          return {
            id: book._id.toString(),
            title: book.title,
            author: book.author,
            description: book.description,
            genre: book.genre,
            year: book.year,
            addedBy: book.addedBy,
            createdAt: book.createdAt,
            user: {
              id: (book.addedBy as any)._id.toString(),
              name: (book.addedBy as any).name,
              email: (book.addedBy as any).email,
            },
            averageRating: Math.round(averageRating * 10) / 10,
            reviewCount: reviews.length,
          };
        })
      );

      res.json({ books: booksWithDetails, total });
    } catch (error: any) {
      console.error('Get books error:', error);
      res.status(500).json({ message: 'Server error fetching books' });
    }
  });

  app.get('/api/books/:id', async (req, res) => {
    try {
      const book = await BookModel.findById(req.params.id).populate('addedBy', 'name email');
      if (!book) {
        return res.status(404).json({ message: 'Book not found' });
      }

      const reviews = await ReviewModel.find({ bookId: book._id });
      const averageRating = reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

      const bookResponse = {
        id: book._id.toString(),
        title: book.title,
        author: book.author,
        description: book.description,
        genre: book.genre,
        year: book.year,
        addedBy: book.addedBy,
        createdAt: book.createdAt,
        user: {
          id: (book.addedBy as any)._id.toString(),
          name: (book.addedBy as any).name,
          email: (book.addedBy as any).email,
        },
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount: reviews.length,
      };

      res.json(bookResponse);
    } catch (error: any) {
      console.error('Get book error:', error);
      res.status(500).json({ message: 'Server error fetching book' });
    }
  });

  app.post('/api/books', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { title, author, description, genre, year } = req.body;

      if (!title || !author || !description || !genre || !year) {
        return res.status(400).json({ message: 'All fields are required' });
      }

      const book = await BookModel.create({
        title,
        author,
        description,
        genre,
        year: parseInt(year),
        addedBy: req.userId,
      });

      res.status(201).json({ id: book._id.toString() });
    } catch (error: any) {
      console.error('Create book error:', error);
      res.status(500).json({ message: 'Server error creating book' });
    }
  });

  app.patch('/api/books/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const book = await BookModel.findById(req.params.id);
      if (!book) {
        return res.status(404).json({ message: 'Book not found' });
      }

      if (book.addedBy.toString() !== req.userId) {
        return res.status(403).json({ message: 'Not authorized to edit this book' });
      }

      const { title, author, description, genre, year } = req.body;
      await BookModel.findByIdAndUpdate(req.params.id, {
        title,
        author,
        description,
        genre,
        year: parseInt(year),
      });

      res.json({ message: 'Book updated successfully' });
    } catch (error: any) {
      console.error('Update book error:', error);
      res.status(500).json({ message: 'Server error updating book' });
    }
  });

  app.delete('/api/books/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const book = await BookModel.findById(req.params.id);
      if (!book) {
        return res.status(404).json({ message: 'Book not found' });
      }

      if (book.addedBy.toString() !== req.userId) {
        return res.status(403).json({ message: 'Not authorized to delete this book' });
      }

      await ReviewModel.deleteMany({ bookId: book._id });
      await BookModel.findByIdAndDelete(req.params.id);

      res.json({ message: 'Book and all reviews deleted successfully' });
    } catch (error: any) {
      console.error('Delete book error:', error);
      res.status(500).json({ message: 'Server error deleting book' });
    }
  });

  app.get('/api/reviews/:bookId', async (req, res) => {
    try {
      const reviews = await ReviewModel.find({ bookId: req.params.bookId })
        .populate('userId', 'name email')
        .sort({ createdAt: -1 });

      const reviewsResponse = reviews.map(review => ({
        id: review._id.toString(),
        bookId: review.bookId.toString(),
        userId: review.userId,
        rating: review.rating,
        reviewText: review.reviewText,
        createdAt: review.createdAt,
        user: {
          id: (review.userId as any)._id.toString(),
          name: (review.userId as any).name,
          email: (review.userId as any).email,
        },
      }));

      res.json(reviewsResponse);
    } catch (error: any) {
      console.error('Get reviews error:', error);
      res.status(500).json({ message: 'Server error fetching reviews' });
    }
  });

  app.post('/api/books/:bookId/reviews', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { rating, reviewText } = req.body;

      if (!rating || !reviewText) {
        return res.status(400).json({ message: 'Rating and review text are required' });
      }

      if (rating < 1 || rating > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5' });
      }

      const book = await BookModel.findById(req.params.bookId);
      if (!book) {
        return res.status(404).json({ message: 'Book not found' });
      }

      const existingReview = await ReviewModel.findOne({
        bookId: req.params.bookId,
        userId: req.userId,
      });

      if (existingReview) {
        return res.status(400).json({ message: 'You have already reviewed this book' });
      }

      const review = await ReviewModel.create({
        bookId: req.params.bookId,
        userId: req.userId,
        rating: parseInt(rating),
        reviewText,
      });

      res.status(201).json({ id: review._id.toString() });
    } catch (error: any) {
      console.error('Create review error:', error);
      res.status(500).json({ message: 'Server error creating review' });
    }
  });

  app.patch('/api/reviews/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const review = await ReviewModel.findById(req.params.id);
      if (!review) {
        return res.status(404).json({ message: 'Review not found' });
      }

      if (review.userId.toString() !== req.userId) {
        return res.status(403).json({ message: 'Not authorized to edit this review' });
      }

      const { rating, reviewText } = req.body;
      await ReviewModel.findByIdAndUpdate(req.params.id, {
        rating: parseInt(rating),
        reviewText,
      });

      res.json({ message: 'Review updated successfully' });
    } catch (error: any) {
      console.error('Update review error:', error);
      res.status(500).json({ message: 'Server error updating review' });
    }
  });

  app.delete('/api/reviews/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const review = await ReviewModel.findById(req.params.id);
      if (!review) {
        return res.status(404).json({ message: 'Review not found' });
      }

      if (review.userId.toString() !== req.userId) {
        return res.status(403).json({ message: 'Not authorized to delete this review' });
      }

      await ReviewModel.findByIdAndDelete(req.params.id);
      res.json({ message: 'Review deleted successfully' });
    } catch (error: any) {
      console.error('Delete review error:', error);
      res.status(500).json({ message: 'Server error deleting review' });
    }
  });

  app.get('/api/users/me/books', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const books = await BookModel.find({ addedBy: req.userId })
        .populate('addedBy', 'name email')
        .sort({ createdAt: -1 });

      const booksWithDetails = await Promise.all(
        books.map(async (book) => {
          const reviews = await ReviewModel.find({ bookId: book._id });
          const averageRating = reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : 0;

          return {
            id: book._id.toString(),
            title: book.title,
            author: book.author,
            description: book.description,
            genre: book.genre,
            year: book.year,
            addedBy: book.addedBy,
            createdAt: book.createdAt,
            user: {
              id: (book.addedBy as any)._id.toString(),
              name: (book.addedBy as any).name,
              email: (book.addedBy as any).email,
            },
            averageRating: Math.round(averageRating * 10) / 10,
            reviewCount: reviews.length,
          };
        })
      );

      res.json(booksWithDetails);
    } catch (error: any) {
      console.error('Get user books error:', error);
      res.status(500).json({ message: 'Server error fetching user books' });
    }
  });

  app.get('/api/users/me/reviews', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const reviews = await ReviewModel.find({ userId: req.userId })
        .populate('userId', 'name email')
        .sort({ createdAt: -1 });

      const reviewsResponse = reviews.map(review => ({
        id: review._id.toString(),
        bookId: review.bookId.toString(),
        userId: review.userId,
        rating: review.rating,
        reviewText: review.reviewText,
        createdAt: review.createdAt,
        user: {
          id: (review.userId as any)._id.toString(),
          name: (review.userId as any).name,
          email: (review.userId as any).email,
        },
      }));

      res.json(reviewsResponse);
    } catch (error: any) {
      console.error('Get user reviews error:', error);
      res.status(500).json({ message: 'Server error fetching user reviews' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
