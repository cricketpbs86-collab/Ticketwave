# TicketWave - Complete Online Ticket Booking Platform
# Installation & Setup Guide

# Backend Setup
cd backend
npm install
# Create .env file with:
# PORT=5000
# MONGODB_URI=mongodb://localhost:27017/ticketwave
# JWT_SECRET=your_super_secret_key_change_this
# EMAIL_USER=your_email@gmail.com
# EMAIL_PASS=your_app_password
# STRIPE_SECRET_KEY=your_stripe_secret_key
# CLOUDINARY_CLOUD_NAME=your_cloud_name
# CLOUDINARY_API_KEY=your_api_key
# CLOUDINARY_API_SECRET=your_api_secret
# FRONTEND_URL=http://localhost:3000

# Start backend
npm run dev

# Frontend - serve with live server or:
npx live-server frontend --port=3000

# Default Admin Login (after signup, set role manually in DB)
# Or run seed script: node seed.js