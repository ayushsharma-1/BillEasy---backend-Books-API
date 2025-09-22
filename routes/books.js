const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Book = require('../models/Book');
const Review = require('../models/Review');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('author').optional().isString().trim(),
  query('genre').optional().isString().trim()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {};
    
    if (req.query.author) {
      filter.author = new RegExp(req.query.author, 'i');
    }
    
    if (req.query.genre) {
      filter.genre = new RegExp(req.query.genre, 'i');
    }

    const books = await Book.find(filter)
      .populate('addedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Book.countDocuments(filter);

    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      data: {
        books,
        pagination: {
          currentPage: page,
          totalPages,
          totalBooks: total,
          hasNextPage,
          hasPrevPage,
          limit
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

router.post('/', auth, [
  body('title')
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('author')
    .notEmpty()
    .withMessage('Author is required')
    .isLength({ max: 100 })
    .withMessage('Author name cannot exceed 100 characters'),
  body('genre')
    .notEmpty()
    .withMessage('Genre is required')
    .isLength({ max: 50 })
    .withMessage('Genre cannot exceed 50 characters'),
  body('description')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters'),
  body('publishedYear')
    .optional()
    .isInt({ min: 1000, max: new Date().getFullYear() + 1 })
    .withMessage('Published year must be a valid year')
], async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg
      });
    }

    const { title, author, genre, description, publishedYear } = req.body;

    // Check if book already exists (same title and author)
    const existingBook = await Book.findOne({
      title: new RegExp(`^${title}$`, 'i'),
      author: new RegExp(`^${author}$`, 'i')
    });

    if (existingBook) {
      return res.status(400).json({
        success: false,
        error: 'A book with the same title and author already exists'
      });
    }

    // Create new book
    const book = new Book({
      title: title.trim(),
      author: author.trim(),
      genre: genre.trim(),
      description: description?.trim(),
      publishedYear,
      addedBy: req.user._id
    });

    await book.save();

    // Populate the addedBy field before sending response
    await book.populate('addedBy', 'username');

    res.status(201).json({
      success: true,
      data: { book }
    });

  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const bookId = req.params.id;

    // Validate ObjectId format
    if (!bookId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid book ID format'
      });
    }

    // Get book details
    const book = await Book.findById(bookId).populate('addedBy', 'username');

    if (!book) {
      return res.status(404).json({
        success: false,
        error: 'Book not found'
      });
    }

    // Pagination for reviews
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get reviews for this book
    const reviews = await Review.find({ book: bookId })
      .populate('user', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total review count
    const totalReviews = await Review.countDocuments({ book: bookId });
    const totalPages = Math.ceil(totalReviews / limit);

    res.json({
      success: true,
      data: {
        book,
        reviews: {
          data: reviews,
          pagination: {
            currentPage: page,
            totalPages,
            totalReviews,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
            limit
          }
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

router.post('/:id/reviews', auth, [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Comment cannot exceed 1000 characters')
], async (req, res, next) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg
      });
    }

    const bookId = req.params.id;
    const { rating, comment } = req.body;

    // Validate ObjectId format
    if (!bookId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid book ID format'
      });
    }

    // Check if book exists
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: 'Book not found'
      });
    }

    // Check if user already reviewed this book
    const existingReview = await Review.findOne({
      book: bookId,
      user: req.user._id
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        error: 'You have already reviewed this book. Use PUT to update your review.'
      });
    }

    // Create new review
    const review = new Review({
      book: bookId,
      user: req.user._id,
      rating,
      comment: comment?.trim()
    });

    await review.save();

    // Populate user info
    await review.populate('user', 'username');

    res.status(201).json({
      success: true,
      data: { review }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;