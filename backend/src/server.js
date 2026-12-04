require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

const fs = require('fs');
const initDatabase = require('./database/init');

const db = require('./config/database');
const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');
const trackRoutes = require('./routes/track');
const adminReportRoutes = require('./routes/adminReports');
const dashboardRoutes = require('./routes/dashboard');
const contentRoutes = require('./routes/content');
const adminContentRoutes = require('./routes/adminContent');
const adminUserRoutes = require('./routes/adminUsers');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
// Allow web frontend, mobile Expo Go, and any local IP for development
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:19006',   // Expo web
  'http://localhost:8081',    // Metro bundler
  /^http:\/\/192\.168\./,     // Local WiFi subnet
  /^http:\/\/10\./,           // Local 10.x subnet & Android emulator host
  /^exp:\/\//,                // Expo Go deep link
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    const allowed = allowedOrigins.some(o =>
      o instanceof RegExp ? o.test(origin) : o === origin
    );
    callback(allowed ? null : new Error('Not allowed by CORS'), allowed);
  },
  credentials: true,
}));

// Rate limiting global
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development'
    ? (parseInt(process.env.RATE_LIMIT_MAX) || 5000)
    : (parseInt(process.env.RATE_LIMIT_MAX) || 200),
  message: { error: 'Terlalu banyak permintaan, coba lagi nanti.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS'
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Static files (uploads)
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// Root route
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend API Satgas Anti Narkoba Polinela aktif dan berjalan.',
    endpoints: {
      health: '/api/health',
      reports: '/api/reports',
      track: '/api/track',
      auth: '/api/auth'
    }
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/track', trackRoutes);
app.use('/api/admin/reports', adminReportRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/education', contentRoutes('education_articles'));
app.use('/api/news', contentRoutes('news'));
app.use('/api/agendas', contentRoutes('agendas'));
app.use('/api/admin/education', adminContentRoutes('education_articles'));
app.use('/api/admin/news', adminContentRoutes('news'));
app.use('/api/admin/agendas', adminContentRoutes('agendas'));
const { authenticate, authorize } = require('./middleware/auth');
app.use('/api/admin/users', adminUserRoutes);

// Endpoint daftar anggota Satgas untuk dropdown penugasan
app.get('/api/admin/members', authenticate, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const [members] = await db.query(
      'SELECT id, nama FROM users WHERE aktif = 1 ORDER BY nama ASC'
    );
    res.json({ data: members });
  } catch (error) {
    console.error('Fetch members error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

// Kategori dinamis
app.get('/api/categories', async (req, res) => {
  try {
    const { tipe } = req.query;
    let sql = 'SELECT id, nama, tipe FROM categories';
    const params = [];
    if (tipe) {
      sql += ' WHERE tipe = ?';
      params.push(tipe);
    }
    sql += ' ORDER BY id ASC';
    const [rows] = await db.query(sql, params);
    res.json({ data: rows });
  } catch (err) {
    console.error('Fetch categories error:', err);
    res.status(500).json({ error: 'Gagal memuat kategori.' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan internal.'
      : err.message
  });
});

// Start server
async function startServer() {
  try {
    // Test database connection
    await db.query('SELECT 1');
    console.log('✅ Database terhubung');

    // Inisialisasi tabel & data dasar jika belum ada
    await initDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Gagal menghubungkan database:', error.message);
    console.log('💡 Pastikan MySQL berjalan dan konfigurasi .env sudah benar');
    process.exit(1);
  }
}

startServer();

module.exports = app;
