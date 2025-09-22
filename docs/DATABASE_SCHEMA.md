# Database Schema Design

## Overview
The Book Review API uses MongoDB with Mongoose ODM. The database consists of three main collections: Users, Books, and Reviews.

## Collections

### Users Collection
```javascript
{
  _id: ObjectId,
  username: String (unique, 3-30 chars, alphanumeric),
  email: String (unique, validated email format),
  password: String (hashed with bcrypt, min 6 chars),
  createdAt: Date (automatic),
  updatedAt: Date (automatic)
}
```

**Indexes:**
- `username: 1` (unique)
- `email: 1` (unique)

**Security:**
- Passwords are hashed using bcrypt with cost factor 12
- Password field is excluded from queries by default using `select: false`

### Books Collection
```javascript
{
  _id: ObjectId,
  title: String (required, max 200 chars),
  author: String (required, max 100 chars),
  genre: String (required, max 50 chars),
  description: String (optional, max 2000 chars),
  publishedYear: Number (1000 to current year + 1),
  addedBy: ObjectId (reference to Users),
  averageRating: Number (0-5, calculated from reviews),
  totalReviews: Number (calculated from reviews),
  createdAt: Date (automatic),
  updatedAt: Date (automatic)
}
```

**Indexes:**
- `title: text, author: text` (text index for search)
- `author: 1`
- `genre: 1`
- `createdAt: -1`
- `{title: 1, author: 1}` (compound index to prevent duplicates)

**Virtual Fields:**
- `reviews`: Virtual populate to get all reviews for a book

### Reviews Collection
```javascript
{
  _id: ObjectId,
  book: ObjectId (reference to Books, required),
  user: ObjectId (reference to Users, required),
  rating: Number (1-5, required),
  comment: String (optional, max 1000 chars),
  createdAt: Date (automatic),
  updatedAt: Date (automatic)
}
```

**Indexes:**
- `{book: 1, user: 1}` (unique compound index - one review per user per book)
- `{book: 1, createdAt: -1}` (for pagination of book reviews)
- `{user: 1, createdAt: -1}` (for user's reviews)

## Relationships

### One-to-Many Relationships
1. **User → Books**: One user can add many books
   - `Book.addedBy` references `User._id`

2. **User → Reviews**: One user can write many reviews
   - `Review.user` references `User._id`

3. **Book → Reviews**: One book can have many reviews
   - `Review.book` references `Book._id`

### Business Rules
1. **Unique Reviews**: Each user can only review a book once
   - Enforced by unique compound index on `{book, user}`

2. **Rating Calculation**: Book ratings are calculated dynamically
   - `averageRating` and `totalReviews` are updated via middleware when reviews are added/updated/deleted

3. **Cascade Operations**: When reviews are modified, book ratings are automatically recalculated

## Data Integrity

### Validation Rules
- **Username**: 3-30 characters, alphanumeric only
- **Email**: Must be valid email format, case-insensitive
- **Password**: Minimum 6 characters, stored as hash
- **Rating**: Integer between 1-5
- **Published Year**: Between 1000 and next year

### Referential Integrity
- All references use MongoDB ObjectId
- Proper error handling for missing references
- Cascade updates for rating calculations

### Security Measures
- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- Rate limiting on API endpoints
- CORS and security headers

## Performance Optimizations

### Indexing Strategy
- Text indexes for search functionality
- Compound indexes for common query patterns
- Single field indexes for filtering and sorting

### Query Optimization
- Use of `.lean()` for read-only operations
- Selective field projection
- Pagination to limit result sets
- Aggregation pipelines for complex calculations

### Caching Considerations
- Book ratings are pre-calculated and stored
- Search queries can benefit from result caching
- User sessions cached via JWT tokens

## Migration Strategy
For production deployment:
1. Create indexes before importing data
2. Use bulk operations for initial data import
3. Set up proper MongoDB replica set
4. Configure connection pooling
5. Set up monitoring and alerting

## Backup Strategy
- Regular database backups
- Point-in-time recovery capability
- Separate backup of user data (GDPR compliance)
- Test restore procedures regularly