import { useState } from 'react';
import { Building2, User, Phone, FileText, Upload, CheckCircle2, AlertTriangle, Download, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function LaporkanEksternal() {
  const [loading, setLoading] = useState(false);
  const [submittedCode, setSubmittedCode] = useState(null);
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    instansi: '',
    nama_petugas: '',
    kontak: '',
    no_referensi: '',
    category_id: 'Dugaan Peredaran',
    location: '',
    incident_date: '',
    description: '',
    involved_parties: '',
  });
  const [files, setFiles] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selected].slice(0, 5));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.instansi || !formData.nama_petugas || !formData.kontak) {
      toast.error('Mohon lengkapi instansi, nama petugas, dan kontak.');
      return;
    }
    if (formData.description.length < 30) {
      toast.error('Ringkasan kasus minimal 30 karakter.');
      return;
    }

    setLoading(true);
    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
      });
      files.forEach(file => {
        data.append('attachments', file);
      });

      const res = await api.post('/reports/external', data);
      setSubmittedCode(res.data.tracking_code);
      toast.success('Laporan pihak eksternal berhasil diterima');
    } catch (err) {
      console.error('Eksternal report error:', err);
      const errMsg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Gagal mengirim laporan eksternal ke database.';
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  if (submittedCode) {
    return (
      <div className="pt-28 pb-20 px-4 max-w-xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Laporan Resmi Berhasil Didaftarkan</h2>
        <p className="text-sm text-slate-600">
          Laporan dari instansi Anda telah masuk ke sistem Satgas Anti Narkoba Polinela dengan penanda "Eksternal".
        </p>

        <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-xl">
          <span className="text-[10px] text-accent font-bold tracking-widest block mb-2">KODE TIKET EKSTERNAL</span>
          <div className="text-3xl font-mono font-black py-2">{submittedCode}</div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(submittedCode);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 text-xs font-semibold rounded-xl inline-flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-accent" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Tersalin' : 'Salin Kode Tiket'}
          </button>
        </div>

        <div className="pt-4">
          <a href="/lacak" className="btn-primary !py-2.5 !px-6 text-sm">
            Pantau Status Penanganan
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <span className="text-xs uppercase tracking-widest text-secondary font-bold">FR-2 Modul Khusus</span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-2">Pelaporan Pihak Eksternal & Kepolisian</h1>
        <p className="text-slate-600 mt-2 text-sm max-w-lg mx-auto">
          Digunakan oleh BNN, Kepolisian RI, atau instansi mitra untuk pengiriman laporan kasus terstruktur beserta lampiran surat kedinasan.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl shadow-slate-100">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Data Petugas / Instansi */}
          <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-200/60 space-y-4">
            <h3 className="font-bold text-blue-900 text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-700" />
              Identitas Instansi Pelapor
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Instansi *</label>
                <input
                  type="text"
                  name="instansi"
                  required
                  placeholder="Contoh: BNNP Lampung / Polresta Bandar Lampung"
                  value={formData.instansi}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Petugas / Penyidik *</label>
                <input
                  type="text"
                  name="nama_petugas"
                  required
                  placeholder="Nama lengkap & gelar petugas"
                  value={formData.nama_petugas}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kontak Petugas / Telepon Resmi *</label>
                <input
                  type="text"
                  name="kontak"
                  required
                  placeholder="Nomor HP/Telepon kantor"
                  value={formData.kontak}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Surat / Referensi (Opsional)</label>
                <input
                  type="text"
                  name="no_referensi"
                  placeholder="Contoh: B/124/X/2026/BNNP"
                  value={formData.no_referensi}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Rincian Kasus */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Perkara</label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  className="select-field"
                >
                  <option value="Dugaan Peredaran">Dugaan Peredaran Jaringan</option>
                  <option value="Penyalahgunaan/Konsumsi di Kampus">Penyalahgunaan / Konsumsi</option>
                  <option value="Kepemilikan Barang Terlarang">Kepemilikan Barang Terlarang</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Kejadian / Temuan</label>
                <input
                  type="date"
                  name="incident_date"
                  value={formData.incident_date}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lokasi Terkait / Kampus Polinela</label>
              <input
                type="text"
                name="location"
                placeholder="Lokasi penangkapan/dugaan di area kampus"
                value={formData.location}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama / Terduga Sivitas yang Terkait (Jika Ada)</label>
              <input
                type="text"
                name="involved_parties"
                placeholder="Nama mahasiswa / pegawai terduga (jika dalam penyelidikan)"
                value={formData.involved_parties}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ringkasan Kronologi Kasus / Permintaan Koordinasi *</label>
              <textarea
                name="description"
                rows={4}
                required
                placeholder="Rincian informasi kasus untuk ditindaklanjuti oleh pimpinan Polinela dan Satgas Anti Narkoba (min 30 karakter)..."
                value={formData.description}
                onChange={handleChange}
                className="textarea-field"
              />
            </div>

            {/* Lampiran Surat Resmi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lampiran Berkas / Surat Dinas (PDF / Foto)</label>
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-900 file:text-white hover:file:bg-blue-800 cursor-pointer border border-slate-200 rounded-xl p-2"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button type="submit" disabled={loading} className="btn-primary !bg-blue-900 !py-3 !px-8">
              {loading ? 'Mengirim...' : 'Kirim Laporan Resmi Eksternal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
