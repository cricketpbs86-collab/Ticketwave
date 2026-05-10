// backend/routes/events.js
const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const { auth } = require('../middleware/auth');

// Get all events with filters
router.get('/', async (req, res) => {
  try {
    const { category, search, status, limit, page, trending, featured } = req.query;
    const query = {};
    
    if (category) query.category = category;
    if (status) query.status = status;
    if (trending === 'true') query.isTrending = true;
    if (featured === 'true') query.isFeatured = true;
    if (search) {
      query.$text = { $search: search };
    }
    
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const skip = (pageNum - 1) * limitNum;
    
    const events = await Event.find(query)
      .sort({ date: 1, totalBookings: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await Event.countDocuments(query);
    
    res.json({
      events,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single event
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get event seats
router.get('/:id/seats', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select('seats ticketTiers');
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    res.json({
      seats: event.seats,
      ticketTiers: event.ticketTiers
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get events by category (for homepage)
router.get('/categories/:category', async (req, res) => {
  try {
    const events = await Event.find({ 
      category: req.params.category,
      status: { $ne: 'cancelled' }
    }).limit(6);
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;