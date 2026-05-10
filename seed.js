// backend/seed.js - Run to create sample data
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Event = require('./models/Event');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

dotenv.config();

mongoose.connect(process.env.MONGODB_URI);

const sampleEvents = [
  {
    title: "Neon Nights Festival",
    description: "The biggest electronic music festival of the year with top DJs from around the world.",
    category: "festival",
    bannerImage: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800",
    venue: { name: "City Park Arena", city: "Los Angeles", address: "123 Event St" },
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    ticketTiers: { vip: { price: 299, quantity: 100, available: 100 }, premium: { price: 149, quantity: 500, available: 500 }, standard: { price: 79, quantity: 1000, available: 1000 } },
    status: "upcoming",
    isTrending: true,
    isFeatured: true
  },
  {
    title: "Coldplay Music of the Spheres",
    description: "Experience the magic of Coldplay live in concert.",
    category: "concert",
    bannerImage: "https://images.unsplash.com/photo-1501612780327-45045538702b?w=800",
    venue: { name: "Stadium Arena", city: "New York", address: "456 Music Ave" },
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    ticketTiers: { vip: { price: 399, quantity: 50, available: 50 }, premium: { price: 199, quantity: 300, available: 300 }, standard: { price: 99, quantity: 800, available: 800 } },
    status: "upcoming",
    isTrending: true,
    isFeatured: true
  },
  {
    title: "IPL Final 2024",
    description: "Watch the biggest cricket match of the year live.",
    category: "cricket",
    bannerImage: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800",
    venue: { name: "National Stadium", city: "Mumbai", address: "789 Sports Rd" },
    date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
    ticketTiers: { vip: { price: 499, quantity: 200, available: 200 }, premium: { price: 249, quantity: 1000, available: 1000 }, standard: { price: 99, quantity: 5000, available: 5000 } },
    status: "upcoming",
    isTrending: true
  }
];

async function seed() {
  try {
    await Event.deleteMany({});
    await Event.insertMany(sampleEvents);
    
    // Create admin user
    const adminExists = await User.findOne({ email: 'admin@ticketwave.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      await User.create({
        name: 'Admin User',
        email: 'admin@ticketwave.com',
        password: hashedPassword,
        role: 'admin',
        isVerified: true
      });
      console.log('Admin created: admin@ticketwave.com / admin123');
    }
    
    console.log('Database seeded!');
    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seed();