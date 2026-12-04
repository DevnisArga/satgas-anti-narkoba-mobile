const express = require('express');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

// Upload config for content images
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => {
    const name = crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase();
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  }
});

/**
 * Admin CMS routes factory (FR-4)
 */
function adminContentRoutes(tableName) {
  const router = express.Router();
  router.use(authenticate, authorize('admin', 'super_admin'));

  // Helper: generate slug
  function slugify(text) {
    return text.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  /**
   * GET - List semua (termasuk draft)
   */
  router.get('/', async (req, res) => {
    try {
      const { page = 1, limit = 20, status } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);

      let where = '1=1';
      const params = [];
      if (status) {
        where += ' AND t.status = ?';
        params.push(status);
      }

      const [countResult] = await db.query(
        `SELECT COUNT(*) as total FROM ${tableName} t WHERE ${where}`, params
      );

      const [items] = await db.query(
        `SELECT t.*, c.nama as kategori, u.nama as author
         FROM ${tableName} t
         LEFT JOIN categories c ON t.category_id = c.id
         LEFT JOIN users u ON t.author_id = u.id
         WHERE ${where}
         ORDER BY t.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, parseInt(limit), offset]
      );

      res.json({
        data: items,
        pagination: {
          total: countResult[0].total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(countResult[0].total / parseInt(limit))
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Terjadi kesalahan server.' });
    }
  });

  /**
   * POST - Create
   */
  router.post('/', upload.single('gambar'), [
    body('judul').notEmpty().withMessage('Judul wajib diisi.'),
    body('isi').notEmpty().withMessage('Isi konten wajib diisi.')
  ], async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { judul, isi, category_id, status = 'draft', tanggal, waktu, lokasi } = req.body;
      const slug = slugify(judul) + '-' + Date.now().toString(36);
      const gambar = req.file ? req.file.filename : null;

      let columns = 'judul, slug, isi, gambar, category_id, status, author_id';
      let placeholders = '?, ?, ?, ?, ?, ?, ?';
      let values = [judul, slug, isi, gambar, category_id || null, status, req.user.id];

      if (tableName === 'news' || tableName === 'agendas') {
        columns += ', tanggal';
        placeholders += ', ?';
        values.push(tanggal || null);
      }
      if (tableName === 'agendas') {
        columns += ', waktu, lokasi';
        placeholders += ', ?, ?';
        values.push(waktu || null, lokasi || null);
      }

      const [result] = await db.query(
        `INSERT INTO ${tableName} (${columns}) VALUES (${placeholders})`,
        values
      );

      await logAudit(req.user.id, 'CREATE_CONTENT', `${tableName}:${result.insertId}`, judul, req.ip);

      res.status(201).json({ message: 'Konten berhasil dibuat.', id: result.insertId, slug });
    } catch (error) {
      console.error('Create content error:', error);
      res.status(500).json({ error: 'Terjadi kesalahan server.' });
    }
  });

  /**
   * PUT - Update
   */
  router.put('/:id', upload.single('gambar'), async (req, res) => {
    try {
      const { judul, isi, category_id, status, tanggal, waktu, lokasi } = req.body;
      const { id } = req.params;

      let updates = [];
      let values = [];

      if (judul) { updates.push('judul = ?'); values.push(judul); }
      if (isi) { updates.push('isi = ?'); values.push(isi); }
      if (category_id !== undefined) { updates.push('category_id = ?'); values.push(category_id || null); }
      if (status) { updates.push('status = ?'); values.push(status); }
      if (req.file) {
        updates.push('gambar = ?');
        values.push(req.file.filename);
      } else if (req.body.remove_gambar === 'true' || req.body.remove_gambar === true) {
        updates.push('gambar = NULL');
      }
      if (tanggal !== undefined) { updates.push('tanggal = ?'); values.push(tanggal || null); }
      if (waktu !== undefined) { updates.push('waktu = ?'); values.push(waktu || null); }
      if (lokasi !== undefined) { updates.push('lokasi = ?'); values.push(lokasi || null); }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'Tidak ada data yang diubah.' });
      }

      values.push(id);
      await db.query(`UPDATE ${tableName} SET ${updates.join(', ')} WHERE id = ?`, values);

      await logAudit(req.user.id, 'UPDATE_CONTENT', `${tableName}:${id}`, null, req.ip);

      res.json({ message: 'Konten berhasil diperbarui.' });
    } catch (error) {
      console.error('Update content error:', error);
      res.status(500).json({ error: 'Terjadi kesalahan server.' });
    }
  });

  /**
   * DELETE - Delete
   */
  router.delete('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await db.query(`DELETE FROM ${tableName} WHERE id = ?`, [id]);
      await logAudit(req.user.id, 'DELETE_CONTENT', `${tableName}:${id}`, null, req.ip);
      res.json({ message: 'Konten berhasil dihapus.' });
    } catch (error) {
      console.error('Delete content error:', error);
      res.status(500).json({ error: 'Terjadi kesalahan server.' });
    }
  });

  return router;
}

module.exports = adminContentRoutes;
