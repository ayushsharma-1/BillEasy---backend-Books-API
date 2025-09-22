# Book Review API

A RESTful API for managing books and reviews built with Node.js, Express, and MongoDB.

## Features

- User authentication with JWT
- CRUD operations for books and reviews
- User authorization (users can only modify their own reviews)
- Search functionality with partial matching
- Pagination for books and reviews
- Rating calculation for books
- Secure API with rate limiting and validation

## Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JSON Web Tokens (JWT)
- **Security**: bcryptjs for password hashing, helmet for security headers
- **Validation**: express-validator
- **Development**: nodemon for auto-restart

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd book-review-api
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/bookreview
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d
```

4. Make sure MongoDB is running

5. Start the server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication

#### Register a new user
```http
POST /api/auth/signup
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Books

#### Get all books (with pagination and filtering)
```http
GET /api/books?page=1&limit=10&author=tolkien&genre=fantasy
```

#### Add a new book (Authenticated)
```http
POST /api/books
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "title": "The Lord of the Rings",
  "author": "J.R.R. Tolkien",
  "genre": "Fantasy",
  "description": "A epic fantasy novel...",
  "publishedYear": 1954
}
```

#### Get book details by ID
```http
GET /api/books/:id
```

### Reviews

#### Submit a review (Authenticated)
```http
POST /api/books/:id/reviews
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "rating": 5,
  "comment": "Amazing book! Highly recommended."
}
```

#### Update your review
```http
PUT /api/reviews/:id
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "rating": 4,
  "comment": "Good book, but not perfect."
}
```

#### Delete your review
```http
DELETE /api/reviews/:id
Authorization: Bearer <your-jwt-token>
```

### Search

#### Search books by title or author
```http
GET /api/search?q=tolkien
GET /api/search?q=lord%20rings
```

## Database Schema

### User Model
```javascript
{
  username: String (required, unique),
  email: String (required, unique),
  password: String (required, hashed),
  createdAt: Date
}
```

### Book Model
```javascript
{
  title: String (required),
  author: String (required),
  genre: String (required),
  description: String,
  publishedYear: Number,
  addedBy: ObjectId (User reference),
  averageRating: Number (calculated),
  totalReviews: Number (calculated),
  createdAt: Date
}
```

### Review Model
```javascript
{
  book: ObjectId (Book reference, required),
  user: ObjectId (User reference, required),
  rating: Number (required, 1-5),
  comment: String,
  createdAt: Date,
  updatedAt: Date
}
```

## Design Decisions

1. **One Review Per User Per Book**: Users can only submit one review per book but can update or delete their existing review.

2. **JWT Authentication**: Stateless authentication using JWT tokens with 7-day expiration.

3. **Calculated Ratings**: Book ratings are calculated dynamically from all reviews rather than stored statically.

4. **Pagination**: Default pagination limits to prevent large data transfers.

5. **Case-Insensitive Search**: Search functionality uses regex for partial, case-insensitive matching.

6. **Security**: Rate limiting, CORS, helmet for security headers, and password hashing.

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "error": "Error message here"
}
```

Success responses:
```json
{
  "success": true,
  "data": { ... }
}
```

## Development

For development with auto-restart:
```bash
npm run dev
```

For production:
```bash
npm start
```

## License

MIT License