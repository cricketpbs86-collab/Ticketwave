// frontend/js/main.js
// API Base URL
const API_URL = 'http://localhost:5000/api';

// Auth state
let currentUser = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initGSAP();
  initSwiper();
  loadEvents();
  loadTrendingEvents();
  loadUpcomingEvents();
  loadFeaturedEvents();
  initStatsCounter();
  initAuth();
  initThemeToggle();
  initMobileMenu();
  initNewsletter();
});

// Particles.js
function initParticles() {
  particlesJS('particles-js', {
    particles: {
      number: { value: 80, density: { enable: true, value_area: 800 } },
      color: { value: '#00ffff' },
      shape: { type: 'circle' },
      opacity: { value: 0.5, random: false },
      size: { value: 3, random: true },
      line_linked: { enable: true, distance: 150, color: '#00ffff', opacity: 0.4, width: 1 },
      move: { enable: true, speed: 2, direction: 'none', random: false, straight: false, out_mode: 'out' }
    },
    interactivity: {
      detect_on: 'canvas',
      events: { onhover: { enable: true, mode: 'repulse' }, onclick: { enable: true, mode: 'push' } }
    }
  });
}

// GSAP Animations
function initGSAP() {
  gsap.registerPlugin(ScrollTrigger);
  
  gsap.from('.hero-content', {
    duration: 1,
    y: 100,
    opacity: 0,
    ease: 'power3.out'
  });
  
  gsap.from('.category-card', {
    scrollTrigger: { trigger: '.categories', start: 'top 80%' },
    duration: 0.6,
    y: 50,
    opacity: 0,
    stagger: 0.1
  });
  
  gsap.from('.event-card', {
    scrollTrigger: { trigger: '.upcoming-events', start: 'top 80%' },
    duration: 0.6,
    scale: 0.9,
    opacity: 0,
    stagger: 0.1
  });
}

// Swiper Carousel
function initSwiper() {
  new Swiper('.trending-swiper', {
    slidesPerView: 1,
    spaceBetween: 20,
    navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
    breakpoints: {
      640: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
      1280: { slidesPerView: 4 }
    },
    autoplay: { delay: 3000 }
  });
}

// Load Events from API
async function loadEvents() {
  try {
    const response = await fetch(`${API_URL}/events`);
    const data = await response.json();
    return data.events;
  } catch (error) {
    console.error('Error loading events:', error);
    return [];
  }
}

async function loadTrendingEvents() {
  const response = await fetch(`${API_URL}/events?trending=true&limit=8`);
  const data = await response.json();
  const container = document.getElementById('trendingEvents');
  if (container) {
    container.innerHTML = data.events.map(event => createEventCard(event)).join('');
  }
}

async function loadUpcomingEvents() {
  const response = await fetch(`${API_URL}/events?status=upcoming&limit=6`);
  const data = await response.json();
  const container = document.getElementById('upcomingEvents');
  if (container) {
    container.innerHTML = data.events.map(event => createEventCard(event)).join('');
  }
}

async function loadFeaturedEvents() {
  const response = await fetch(`${API_URL}/events?featured=true&limit=4`);
  const data = await response.json();
  const container = document.getElementById('featuredEvents');
  if (container) {
    container.innerHTML = data.events.map(event => createEventCard(event)).join('');
  }
}

function createEventCard(event) {
  const date = new Date(event.date);
  return `
    <div class="event-card" data-id="${event._id}">
      <div class="event-banner">
        <img src="${event.bannerImage || 'https://picsum.photos/400/300?random=' + event._id}" alt="${event.title}">
        <span class="event-badge">${event.status === 'live' ? '🔴 LIVE' : '📅 UPCOMING'}</span>
      </div>
      <div class="event-content">
        <h3 class="event-title">${event.title}</h3>
        <div class="event-info">
          <span><i class="fas fa-calendar"></i> ${date.toLocaleDateString()}</span>
          <span><i class="fas fa-map-marker-alt"></i> ${event.venue?.city || 'TBD'}</span>
        </div>
        <div class="price">From $${event.ticketTiers?.standard?.price || 0}</div>
        <button class="btn-book" onclick="window.location.href='event-details.html?id=${event._id}'">Book Now</button>
      </div>
    </div>
  `;
}

// Stats Counter Animation
function initStatsCounter() {
  const counters = document.querySelectorAll('.stat-number');
  const speed = 200;
  
  const animateCounter = (counter) => {
    const target = parseInt(counter.getAttribute('data-target'));
    let count = 0;
    const increment = target / speed;
    
    const updateCount = () => {
      count += increment;
      if (count < target) {
        counter.innerText = Math.ceil(count);
        setTimeout(updateCount, 20);
      } else {
        counter.innerText = target;
      }
    };
    updateCount();
  };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  
  counters.forEach(counter => observer.observe(counter));
}

// Auth Management
function initAuth() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  
  if (token && user) {
    currentUser = user;
    document.getElementById('authButtons').style.display = 'none';
    document.getElementById('userMenu').style.display = 'flex';
    document.getElementById('userAvatar').src = user.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name);
  }
  
  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
  });
}

// Theme Toggle
function initThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  toggle?.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const icon = toggle.querySelector('i');
    if (document.body.classList.contains('light-mode')) {
      icon.classList.remove('fa-moon');
      icon.classList.add('fa-sun');
      document.documentElement.style.setProperty('--dark-bg', '#f0f0f0');
      document.documentElement.style.setProperty('--text-primary', '#1a1a2e');
    } else {
      icon.classList.remove('fa-sun');
      icon.classList.add('fa-moon');
      document.documentElement.style.setProperty('--dark-bg', '#0a0a2a');
      document.documentElement.style.setProperty('--text-primary', '#ffffff');
    }
  });
}

// Mobile Menu
function initMobileMenu() {
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  
  hamburger?.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    hamburger.classList.toggle('active');
  });
}

// Newsletter Subscription
function initNewsletter() {
  const form = document.getElementById('newsletterForm');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.querySelector('input').value;
    
    // Simulate subscription
    showNotification('Subscribed successfully! Check your inbox.', 'success');
    form.reset();
  });
}

// Search Functionality
document.getElementById('searchBtn')?.addEventListener('click', () => {
  const query = document.getElementById('searchInput').value;
  if (query) {
    window.location.href = `events.html?search=${encodeURIComponent(query)}`;
  }
});

// Category Filters
document.querySelectorAll('.category-card').forEach(card => {
  card.addEventListener('click', () => {
    const category = card.dataset.category;
    window.location.href = `events.html?category=${category}`;
  });
});

// Notification System
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
      <span>${message}</span>
    </div>
  `;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }, 100);
}