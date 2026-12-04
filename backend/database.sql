-- ========================================================
-- Database: satgas_antinarkoba
-- Sistem Informasi Satgas Anti Narkoba Politeknik Negeri Lampung
-- ========================================================

CREATE DATABASE IF NOT EXISTS `satgas_antinarkoba` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `satgas_antinarkoba`;

-- --------------------------------------------------------
-- Tabel: users (Admin & Petugas Satgas)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  `aktif` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: categories
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(100) NOT NULL,
  `tipe` ENUM('laporan', 'edukasi', 'berita', 'agenda') NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: reports (Laporan Pengaduan)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `tracking_code_hash` VARCHAR(255) NOT NULL UNIQUE,
  `source` ENUM('internal', 'eksternal') NOT NULL DEFAULT 'internal',
  `mode` ENUM('teridentifikasi') NOT NULL DEFAULT 'teridentifikasi',
  `category_id` INT,
  `location` VARCHAR(255),
  `incident_date` DATE,
  `incident_time` TIME,
  `description` TEXT NOT NULL,
  `involved_parties` TEXT,
  `extra_info` TEXT,
  `urgency` ENUM('rendah', 'sedang', 'tinggi') DEFAULT 'sedang',
  `status` ENUM('diterima', 'diverifikasi', 'ditindaklanjuti', 'selesai', 'ditolak') NOT NULL DEFAULT 'diterima',
  `assigned_to` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: report_reporters (Data Identitas Pelapor Terenkripsi)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `report_reporters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_id` INT NOT NULL UNIQUE,
  `nama_encrypted` TEXT,
  `nim_nip_encrypted` TEXT,
  `telepon_encrypted` TEXT,
  `email_encrypted` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: report_external_info (Data Instansi Pelapor Eksternal)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `report_external_info` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_id` INT NOT NULL UNIQUE,
  `instansi` VARCHAR(200),
  `nama_petugas` VARCHAR(100),
  `kontak` VARCHAR(100),
  `no_referensi` VARCHAR(100),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: report_attachments (Berkas Bukti)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `report_attachments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_id` INT NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `original_name` VARCHAR(255),
  `mime` VARCHAR(100),
  `size` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: report_status_logs (Riwayat Perubahan Status & Linimasa)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `report_status_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_id` INT NOT NULL,
  `from_status` VARCHAR(50),
  `to_status` VARCHAR(50) NOT NULL,
  `public_note` TEXT,
  `internal_note` TEXT,
  `changed_by` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: report_messages (Pesan Dua Arah Satgas - Pelapor)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `report_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_id` INT NOT NULL,
  `sender` ENUM('satgas', 'pelapor') NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: education_articles
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `education_articles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `judul` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `isi` TEXT,
  `gambar` VARCHAR(500),
  `category_id` INT,
  `status` ENUM('draft', 'terbit') NOT NULL DEFAULT 'draft',
  `author_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: news
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `news` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `judul` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `isi` TEXT,
  `gambar` VARCHAR(500),
  `category_id` INT,
  `status` ENUM('draft', 'terbit') NOT NULL DEFAULT 'draft',
  `tanggal` DATE,
  `author_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: agendas
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `agendas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `judul` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `isi` TEXT,
  `gambar` VARCHAR(500),
  `category_id` INT,
  `status` ENUM('draft', 'terbit') NOT NULL DEFAULT 'draft',
  `tanggal` DATE,
  `waktu` TIME,
  `lokasi` VARCHAR(255),
  `author_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- --------------------------------------------------------
-- Tabel: audit_logs
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT,
  `aksi` VARCHAR(100) NOT NULL,
  `target` VARCHAR(255),
  `detail` TEXT,
  `ip` VARCHAR(45),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ========================================================
-- DATA AWAL (SEED DATA)
-- ========================================================

-- Kategori Default
INSERT IGNORE INTO `categories` (`id`, `nama`, `tipe`) VALUES
(1, 'Penyalahgunaan/Konsumsi di Kampus', 'laporan'),
(2, 'Dugaan Peredaran', 'laporan'),
(3, 'Kepemilikan Barang Terlarang', 'laporan'),
(4, 'Lainnya', 'laporan'),
(5, 'Jenis Narkotika', 'edukasi'),
(6, 'Pencegahan Dini', 'edukasi'),
(7, 'Regulasi & Hukum', 'edukasi'),
(8, 'Berita Umum', 'berita'),
(9, 'Workshop', 'agenda'),
(10, 'Seminar', 'agenda'),
(11, 'Kampanye', 'agenda');

-- Pengguna Default (Password hash bcrypt: admin123 & satgas123)
INSERT IGNORE INTO `users` (`id`, `nama`, `email`, `password_hash`, `role`) VALUES
(1, 'Satgas 1', 'admin@satgas.polinela.ac.id', '$2a$12$e0X9Oa5iAkeS8E2nOa6oVea710Y7uXQ5n5Q0Wq5Z3n4pZ9gCsq2U.', 'super_admin'),
(2, 'Satgas 2', 'anggota1@satgas.polinela.ac.id', '$2a$12$r7YlXh1ZJ2Wl1M9e4.k28OsqtqN/0b70kUq7Z2kUeU30mE1Z0d6Z.', 'admin');

-- Artikel Edukasi Awal
INSERT IGNORE INTO `education_articles` (`id`, `judul`, `slug`, `isi`, `category_id`, `status`, `author_id`) VALUES
(1, 'Mengenal Jenis-Jenis Narkotika dan Bahayanya', 'mengenal-jenis-narkotika', '<h2>Apa Itu Narkotika?</h2><p>Narkotika adalah zat atau obat yang berasal dari tanaman atau bukan tanaman, baik sintetis maupun semi sintetis yang dapat menyebabkan penurunan kesadaran.</p><h3>Golongan I</h3><p>Contoh: Ganja, Sabu (Metamfetamin), Kokain, Heroin.</p><h3>Golongan II & III</h3><p>Contoh: Morfin, Kodein.</p>', 5, 'terbit', 1),
(2, 'Pencegahan Dini: Lindungi Diri dari Bahaya Narkoba', 'pencegahan-dini-narkoba', '<h2>Langkah Pencegahan di Kampus</h2><ul><li>Kenali pergaulan yang sehat</li><li>Kembangkan aktivitas organisasi yang positif</li><li>Segera laporkan jika melihat indikasi peredaran</li></ul>', 6, 'terbit', 1),
(3, 'Regulasi dan Hukum Terkait Narkotika di Indonesia', 'regulasi-hukum-narkotika', '<h2>UU No. 35 Tahun 2009</h2><p>Penyalahgunaan narkoba diancam hukuman pidana minimal 4 tahun, sedangkan pengedar diancam minimal 5 tahun hingga hukuman mati.</p>', 7, 'terbit', 1);

-- Berita Awal
INSERT IGNORE INTO `news` (`id`, `judul`, `slug`, `isi`, `gambar`, `tanggal`, `status`, `author_id`) VALUES
(1, 'Satgas Anti Narkoba Polinela Resmi Dibentuk Bersama BNN Lampung', 'satgas-resmi-dibentuk', '<p>Politeknik Negeri Lampung bersama BNN Provinsi Lampung meresmikan pembentukan satuan tugas penanganan dan pencegahan narkoba di kampus.</p>', 'berita_satgas_bnn.jpg', '2025-07-15', 'terbit', 1),
(2, 'Sosialisasi Bahaya Narkoba Bersama Mahasiswa Baru', 'sosialisasi-bnn-lampung', '<p>Kegiatan sosialisasi bahaya narkoba dan tata cara pelaporan resmi diadakan di GSG Polinela.</p>', 'sosialisasi_maba.jpg', '2026-09-01', 'terbit', 1);

-- Agenda Awal
INSERT IGNORE INTO `agendas` (`id`, `judul`, `slug`, `isi`, `tanggal`, `waktu`, `lokasi`, `category_id`, `status`, `author_id`) VALUES
(1, 'Workshop Deteksi Dini Narkoba untuk Dosen & Tendik', 'workshop-pencegahan-dosen', 'Pelatihan mengenali gelagat dan perubahan perilaku mahasiswa terduga terpapar obat terlarang.', '2026-11-15', '08:00:00', 'Aula Utama Polinela', 9, 'terbit', 1),
(2, 'Seminar Nasional: Kampus Bersih Narkoba 2026', 'seminar-nasional-2026', 'Seminar bersama narasumber Deputi Pencegahan BNN RI dan pimpinan kampus.', '2026-12-01', '09:00:00', 'Gedung Serba Guna Polinela', 10, 'terbit', 1);
