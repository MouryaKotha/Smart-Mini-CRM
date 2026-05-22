const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
require('dotenv').config();

const connectDB = require('./config/db');
const socketConfig = require('./config/socket');
const errorHandler = require('./middleware/errorMiddleware');

// 1. Initialize Express App
const app = express();
const server = http.createServer(app);

// 2. Connect to MongoDB
connectDB();

// 3. Initialize Socket.IO Server
const io = socketConfig.init(server);
app.set('io', io); // Make socket instance accessible in express context if needed

// 4. Apply Security & Logging Middlewares
app.use(helmet()); // Set security HTTP headers
app.use(cors({
  origin: '*', // Allow all origins for easier local demo (limit in prod)
  credentials: true,
}));
app.use(express.json({ limit: '10mb' })); // Body parser (JSON)
app.use(morgan('dev')); // Dev request logging

// 5. Rate Limiting Middleware
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per window
  message: 'Too many requests from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Custom strict rate limiting for login/register to prevent brute force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 authentication requests per window
  message: 'Too many authentication attempts, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Database mode injector middleware
app.use((req, res, next) => {
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 1) {
    res.setHeader('X-Database-Mode', 'offline-json-fallback');
  } else {
    res.setHeader('X-Database-Mode', 'mongodb-cloud-atlas');
  }
  next();
});

// 6. Mount Routers
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/leads', require('./routes/leadRoutes'));
app.use('/api/agents', require('./routes/agentRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/logs', require('./routes/logRoutes'));

// 7. Base API Healthcheck route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Smart Mini Lead Distribution System API is fully operational',
    timestamp: new Date(),
  });
});

// 8. Centralized Global Error Handler Middleware
app.use(errorHandler);

// 9. Startup Listener
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Smart CRM Server booted successfully in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
