const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Hanya Super Admin
router.use(authenticate, authorize('super_admin'));

/**
 * GET /api/admin/users
 * Daftar semua admin/anggota
 */
router.get('/', async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, nama, email, role, aktif, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ data: users });
  } catch (error) {
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * POST /api/admin/users
 * Buat akun admin baru
 */
router.post('/', [
  body('nama').notEmpty().withMessage('Nama wajib diisi.'),
  body('email').isEmail().withMessage('Email tidak valid.'),
  body('password').isLength({ min: 8 }).withMessage('Password minimal 8 karakter.'),
  body('role').isIn(['admin', 'super_admin']).withMessage('Role tidak valid.')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { nama, email, password, role } = req.body;

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email sudah terdaftar.' });
    }

    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, hash, role]
    );

    await logAudit(req.user.id, 'CREATE_USER', `user:${result.insertId}`, email, req.ip);

    res.status(201).json({ message: 'Akun berhasil dibuat.', id: result.insertId });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * PUT /api/admin/users/:id
 * Update akun
 */
router.put('/:id', async (req, res) => {
  try {
    const { nama, email, role, aktif, password } = req.body;
    const { id } = req.params;

    const updates = [];
    const values = [];

    if (nama) { updates.push('nama = ?'); values.push(nama); }
    if (email) { updates.push('email = ?'); values.push(email); }
    if (role) { updates.push('role = ?'); values.push(role); }
    if (aktif !== undefined) { updates.push('aktif = ?'); values.push(aktif ? 1 : 0); }
    if (password) {
      const hash = await bcrypt.hash(password, 12);
      updates.push('password_hash = ?');
      values.push(hash);
    }

    if (updates.length === 0) return res.status(400).json({ error: 'Tidak ada data yang diubah.' });

    values.push(id);
    await db.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);

    await logAudit(req.user.id, 'UPDATE_USER', `user:${id}`, null, req.ip);

    res.json({ message: 'Akun berhasil diperbarui.' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * DELETE /api/admin/users/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Jangan hapus diri sendiri
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun sendiri.' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [id]);
    await logAudit(req.user.id, 'DELETE_USER', `user:${id}`, null, req.ip);

    res.json({ message: 'Akun berhasil dihapus.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;
