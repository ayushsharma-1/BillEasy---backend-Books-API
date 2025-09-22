require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Book = require('../models/Book');
const Review = require('../models/Review');

const sampleUsers = [
  {
    username: 'alice',
    email: 'alice@example.com',
    password: 'password123'
  },
  {
    username: 'bob',
    email: 'bob@example.com', 
    password: 'password123'
  },
  {
    username: 'charlie',
    email: 'charlie@example.com',
    password: 'password123'
  }
];

const sampleBooks = [
  {
    title: 'The Lord of the Rings',
    author: 'J.R.R. Tolkien',
    genre: 'Fantasy',
    description: 'An epic fantasy novel about the quest to destroy the One Ring.',
    publishedYear: 1954
  },
  {
    title: 'Harry Potter and the Philosopher\'s Stone',
    author: 'J.K. Rowling',
    genre: 'Fantasy',
    description: 'The first book in the Harry Potter series about a young wizard.',
    publishedYear: 1997
  },
  {
    title: '1984',
    author: 'George Orwell',
    genre: 'Dystopian Fiction',
    description: 'A dystopian social science fiction novel about totalitarian control.',
    publishedYear: 1949
  },
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    genre: 'Fiction',
    description: 'A novel about racial injustice and moral growth in the American South.',
    publishedYear: 1960
  },
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    genre: 'Fiction',
    description: 'A classic American novel set in the Jazz Age.',
    publishedYear: 1925
  }
];

const sampleReviews = [
  { rating: 5, comment: 'Absolutely brilliant! One of the best books ever written.' },
  { rating: 4, comment: 'Great read, highly recommended for fantasy lovers.' },
  { rating: 5, comment: 'A masterpiece that everyone should read.' },
  { rating: 3, comment: 'Good book but quite long. Worth reading though.' },
  { rating: 4, comment: 'Engaging story with memorable characters.' },
  { rating: 5, comment: 'Couldn\'t put it down! Amazing storyline.' },
  { rating: 4, comment: 'Well written with important themes.' },
  { rating: 2, comment: 'Not my cup of tea, but I can see why others like it.' }
];

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    console.log('Clearing existing data...');
    await Review.deleteMany({});
    await Book.deleteMany({});
    await User.deleteMany({});
    console.log('Existing data cleared');

    console.log('Creating sample users...');
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`Created user: ${user.username}`);
    }

    console.log('Creating sample books...');
    const createdBooks = [];
    for (let i = 0; i < sampleBooks.length; i++) {
      const bookData = {
        ...sampleBooks[i],
        addedBy: createdUsers[i % createdUsers.length]._id
      };
      const book = new Book(bookData);
      await book.save();
      createdBooks.push(book);
      console.log(`Created book: ${book.title}`);
    }

    console.log('Creating sample reviews...');
    let reviewIndex = 0;
    for (const book of createdBooks) {
      const numReviews = Math.floor(Math.random() * 2) + 2;
      const usedUsers = new Set();
      
      for (let i = 0; i < numReviews && reviewIndex < sampleReviews.length; i++) {
        let randomUser;
        let attempts = 0;
        do {
          randomUser = createdUsers[Math.floor(Math.random() * createdUsers.length)];
          attempts++;
        } while (usedUsers.has(randomUser._id.toString()) && attempts < 10);
        
        if (!usedUsers.has(randomUser._id.toString())) {
          usedUsers.add(randomUser._id.toString());
          
          const reviewData = {
            ...sampleReviews[reviewIndex],
            book: book._id,
            user: randomUser._id
          };
          
          const review = new Review(reviewData);
          await review.save();
          console.log(`Created review for "${book.title}" by ${randomUser.username}`);
          reviewIndex++;
        }
      }
    }

    console.log('\\n=== Seed Data Summary ===');
    console.log(`Users created: ${createdUsers.length}`);
    console.log(`Books created: ${createdBooks.length}`);
    console.log(`Reviews created: ${reviewIndex}`);
    
    console.log('\\n=== Sample Login Credentials ===');
    createdUsers.forEach(user => {
      console.log(`Email: ${user.email} | Password: password123`);
    });

    console.log('\\nDatabase seeded successfully!');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
    process.exit(0);
  }
}

seedDatabase();