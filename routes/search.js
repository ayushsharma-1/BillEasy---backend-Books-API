const express = require('express');
const { query, validationResult } = require('express-validator');
const Book = require('../models/Book');

const router = express.Router();

router.get('/', [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg
      });
    }

    const searchQuery = req.query.q.trim();
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const searchFilter = {
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { author: { $regex: searchQuery, $options: 'i' } }
      ]
    };

    const books = await Book.find(searchFilter)
      .populate('addedBy', 'username')
      .select('title author genre description publishedYear averageRating totalReviews createdAt')
      .sort({ 
        averageRating: -1,
        totalReviews: -1,
        createdAt: -1
      })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Book.countDocuments(searchFilter);

    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    const enhancedBooks = books.map(book => {
      let relevanceScore = 0;
      
      if (book.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        relevanceScore += 10;
        
        if (book.title.toLowerCase().startsWith(searchQuery.toLowerCase())) {
          relevanceScore += 5;
        }
      }
      
      if (book.author.toLowerCase().includes(searchQuery.toLowerCase())) {
        relevanceScore += 5;
        
        if (book.author.toLowerCase().startsWith(searchQuery.toLowerCase())) {
          relevanceScore += 2;
        }
      }
      
      return {
        ...book,
        relevanceScore
      };
    });

    enhancedBooks.sort((a, b) => b.relevanceScore - a.relevanceScore);

    res.json({
      success: true,
      data: {
        query: searchQuery,
        books: enhancedBooks,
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

router.get('/suggestions', [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('Search query must be between 1 and 50 characters')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: errors.array()[0].msg
      });
    }

    const searchQuery = req.query.q.trim();
    const limit = 10;

    const searchFilter = {
      $or: [
        { title: { $regex: `^${searchQuery}`, $options: 'i' } },
        { author: { $regex: `^${searchQuery}`, $options: 'i' } }
      ]
    };

    const suggestions = await Book.find(searchFilter)
      .select('title author')
      .limit(limit)
      .lean();

    const uniqueSuggestions = new Set();
    
    suggestions.forEach(book => {
      if (book.title.toLowerCase().startsWith(searchQuery.toLowerCase())) {
        uniqueSuggestions.add(book.title);
      }
      
      if (book.author.toLowerCase().startsWith(searchQuery.toLowerCase())) {
        uniqueSuggestions.add(book.author);
      }
    });

    res.json({
      success: true,
      data: {
        query: searchQuery,
        suggestions: Array.from(uniqueSuggestions).slice(0, limit)
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;