# API Testing Examples

This document provides example requests for testing the Book Review API using curl or any HTTP client like Postman.

## Base URL
```
http://localhost:3000
```

## Authentication Examples

### 1. Register a New User
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "65f1234567890abcdef12345",
      "username": "johndoe",
      "email": "john@example.com"
    }
  }
}
```

### 2. Login User
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

## Book Examples

### 3. Add a New Book (Authenticated)
```bash
curl -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{
    "title": "The Lord of the Rings",
    "author": "J.R.R. Tolkien",
    "genre": "Fantasy",
    "description": "An epic fantasy novel about the quest to destroy the One Ring.",
    "publishedYear": 1954
  }'
```

### 4. Get All Books (with pagination)
```bash
# Basic request
curl http://localhost:3000/api/books

# With pagination and filters
curl "http://localhost:3000/api/books?page=1&limit=5&author=tolkien&genre=fantasy"
```

### 5. Get Book Details by ID
```bash
curl http://localhost:3000/api/books/65f1234567890abcdef12345
```

## Review Examples

### 6. Submit a Review (Authenticated)
```bash
curl -X POST http://localhost:3000/api/books/65f1234567890abcdef12345/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{
    "rating": 5,
    "comment": "Amazing book! One of the best fantasy novels ever written."
  }'
```

### 7. Update Your Review
```bash
curl -X PUT http://localhost:3000/api/reviews/65f1234567890abcdef67890 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{
    "rating": 4,
    "comment": "Great book, but a bit long. Still highly recommended."
  }'
```

### 8. Delete Your Review
```bash
curl -X DELETE http://localhost:3000/api/reviews/65f1234567890abcdef67890 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

### 9. Get Your Reviews
```bash
curl http://localhost:3000/api/reviews/user \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

## Search Examples

### 10. Search Books
```bash
# Search by title or author
curl "http://localhost:3000/api/search?q=tolkien"

# Search with pagination
curl "http://localhost:3000/api/search?q=lord%20rings&page=1&limit=10"
```

### 11. Get Search Suggestions
```bash
curl "http://localhost:3000/api/search/suggestions?q=harr"
```

## Health Check
```bash
curl http://localhost:3000/health
```

## Testing Workflow

### Complete Test Scenario
1. **Setup**: Start the server and MongoDB
2. **Register**: Create a new user account
3. **Login**: Authenticate and get JWT token
4. **Add Books**: Create several books with different genres/authors
5. **Add Reviews**: Submit reviews for the books
6. **Test Search**: Search for books by title/author
7. **Update Review**: Modify one of your reviews
8. **Get Book Details**: Verify average rating calculation
9. **Cleanup**: Delete a review and verify rating update

### Expected HTTP Status Codes
- `200`: Success (GET, PUT, DELETE)
- `201`: Created (POST)
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (not authorized for resource)
- `404`: Not Found (resource doesn't exist)
- `429`: Too Many Requests (rate limited)
- `500`: Internal Server Error

### Common Errors
1. **Invalid ObjectId**: "Invalid ID format"
2. **Duplicate Review**: "You have already reviewed this book"
3. **Unauthorized Access**: "You can only update your own reviews"
4. **Validation Error**: Field-specific validation messages
5. **Authentication Error**: "No token provided" / "Token expired"

## Environment Variables for Testing
Create a `.env.test` file:
```
NODE_ENV=test
PORT=3001
MONGODB_URI=mongodb://localhost:27017/bookreview_test
JWT_SECRET=test-jwt-secret-key
JWT_EXPIRES_IN=1h
```