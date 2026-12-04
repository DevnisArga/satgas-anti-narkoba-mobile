const express = require('express');
const { body, query, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { decrypt } = require('../utils/crypto');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// Semua route memerlukan autentikasi admin
router.use(authenticate, authorize('admin', 'super_admin'));

/**
 * GET /api/admin/members
 * Daftar Satgas aktif untuk dropdown penugasan
 */
router.get('/members', async (req, res) => {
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

/**
 * GET /api/admin/reports
 * Daftar laporan dengan filter & pencarian (FR-5)
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      category_id,
      source,
      urgency,
      search,
      date_from,
      date_to,
      sort = 'newest'
    } = req.query;

    let where = '1=1';
    const params = [];

    if (status) {
      where += ' AND r.status = ?';
      params.push(status);
    }
    if (category_id) {
      where += ' AND r.category_id = ?';
      params.push(category_id);
    }
    if (source) {
      where += ' AND r.source = ?';
      params.push(source);
    }
    if (urgency) {
      where += ' AND r.urgency = ?';
      params.push(urgency);
    }
    if (date_from) {
      where += ' AND r.created_at >= ?';
      params.push(date_from);
    }
    if (date_to) {
      where += ' AND r.created_at <= ?';
      params.push(date_to + ' 23:59:59');
    }

    // Pencarian berdasarkan deskripsi atau lokasi
    if (search) {
      where += ' AND (r.description LIKE ? OR r.location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    const orderBy = sort === 'oldest' ? 'r.created_at ASC' : 'r.created_at DESC';
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Count total
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM reports r WHERE ${where}`,
      params
    );

    // Get reports
    const [reports] = await db.query(
      `SELECT r.*, c.nama as kategori, u.nama as assigned_name
       FROM reports r
       LEFT JOIN categories c ON r.category_id = c.id
       LEFT JOIN users u ON r.assigned_to = u.id
       WHERE ${where}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      data: reports,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult[0].total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Admin reports list error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * GET /api/admin/reports/:id
 * Detail laporan (FR-5)
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [reports] = await db.query(
      `SELECT r.*, c.nama as kategori, u.nama as assigned_name
       FROM reports r
       LEFT JOIN categories c ON r.category_id = c.id
       LEFT JOIN users u ON r.assigned_to = u.id
       WHERE r.id = ?`,
      [id]
    );

    if (reports.length === 0) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan.' });
    }

    const report = reports[0];

    // Ambil attachments
    const [attachments] = await db.query(
      'SELECT * FROM report_attachments WHERE report_id = ?',
      [id]
    );

    // Ambil status logs
    const [statusLogs] = await db.query(
      `SELECT sl.*, u.nama as changed_by_name
       FROM report_status_logs sl
       LEFT JOIN users u ON sl.changed_by = u.id
       WHERE sl.report_id = ?
       ORDER BY sl.created_at ASC`,
      [id]
    );

    // Ambil info reporter (hanya super_admin atau role berwenang)
    let reporter = null;
    if (report.mode === 'teridentifikasi') {
      const [reporters] = await db.query(
        'SELECT * FROM report_reporters WHERE report_id = ?',
        [id]
      );
      if (reporters.length > 0) {
        // Hanya super_admin yang bisa melihat identitas (FR-5, §8)
        if (req.user.role === 'super_admin') {
          reporter = {
            nama: decrypt(reporters[0].nama_encrypted),
            nim_nip: decrypt(reporters[0].nim_nip_encrypted),
            telepon: decrypt(reporters[0].telepon_encrypted),
            email: decrypt(reporters[0].email_encrypted)
          };
          await logAudit(req.user.id, 'VIEW_REPORTER_IDENTITY', `report:${id}`, null, req.ip);
        } else {
          reporter = { restricted: true, message: 'Hanya Satgas yang berwenang yang dapat melihat identitas pelapor.' };
        }
      }
    }

    // Ambil info eksternal
    let externalInfo = null;
    if (report.source === 'eksternal') {
      const [extInfo] = await db.query(
        'SELECT * FROM report_external_info WHERE report_id = ?',
        [id]
      );
      if (extInfo.length > 0) {
        externalInfo = extInfo[0];
      }
    }

    // Pesan
    const [messages] = await db.query(
      'SELECT * FROM report_messages WHERE report_id = ? ORDER BY created_at ASC',
      [id]
    );

    res.json({
      ...report,
      attachments,
      status_logs: statusLogs,
      reporter,
      external_info: externalInfo,
      messages
    });

  } catch (error) {
    console.error('Admin report detail error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * PATCH /api/admin/reports/:id/status
 * Ubah status laporan (FR-5)
 */
router.patch('/:id/status', [
  body('status').isIn(['diterima', 'diverifikasi', 'ditindaklanjuti', 'selesai', 'ditolak']).withMessage('Status tidak valid.'),
  body('public_note').optional().isString(),
  body('internal_note').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, public_note, internal_note } = req.body;

    // Ambil status saat ini
    const [reports] = await db.query('SELECT status FROM reports WHERE id = ?', [id]);
    if (reports.length === 0) {
      return res.status(404).json({ error: 'Laporan tidak ditemukan.' });
    }

    const currentStatus = reports[0].status;

    // Update status
    await db.query('UPDATE reports SET status = ? WHERE id = ?', [status, id]);

    // Log perubahan status
    await db.query(
      `INSERT INTO report_status_logs (report_id, from_status, to_status, public_note, internal_note, changed_by) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, currentStatus, status, public_note || null, internal_note || null, req.user.id]
    );

    await logAudit(req.user.id, 'CHANGE_STATUS', `report:${id}`, `${currentStatus} → ${status}`, req.ip);

    res.json({ message: 'Status berhasil diperbarui.', from: currentStatus, to: status });

  } catch (error) {
    console.error('Change status error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

/**
 * PATCH /api/admin/reports/:id/assign
 * Penugasan ke anggota (FR-5)
 */
router.patch('/:id/assign', [
  body('assigned_to').notEmpty().withMessage('Anggota harus dipilih.').isNumeric().withMessage('ID anggota tidak valid.').toInt(),
  body('urgency').optional().isIn(['rendah', 'sedang', 'tinggi'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { assigned_to, urgency } = req.body;

    const updates = ['assigned_to = ?'];
    const params = [assigned_to];

    if (urgency) {
      updates.push('urgency = ?');
      params.push(urgency);
    }

    params.push(id);
    await db.query(`UPDATE reports SET ${updates.join(', ')} WHERE id = ?`, params);

    await logAudit(req.user.id, 'ASSIGN_REPORT', `report:${id}`, `assigned_to:${assigned_to}`, req.ip);

    res.json({ message: 'Penugasan berhasil.' });
  } catch (error) {
    console.error('Assign error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server.' });
  }
});

module.exports = router;
