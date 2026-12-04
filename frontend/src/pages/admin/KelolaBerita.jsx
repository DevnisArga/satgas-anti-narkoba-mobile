import { useState, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, Newspaper, Image, Upload, X, Calendar, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function KelolaBerita() {
  const [news, setNews] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    judul: '',
    isi: '',
    tanggal: new Date().toISOString().slice(0, 10),
    status: 'terbit'
  });
  const [editId, setEditId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    try {
      const res = await api.get('/admin/news');
      setNews(res.data.data || []);
    } catch (err) {
      console.error('Fetch news error:', err);
      toast.error('Gagal memuat berita dari server');
    }
  };

  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({
      judul: '',
      isi: '',
      tanggal: new Date().toISOString().slice(0, 10),
      status: 'terbit'
    });
    setSelectedFile(null);
    setPreviewUrl(null);
    setExistingImage(null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditId(item.id);
    setFormData({
      judul: item.judul || '',
      isi: item.isi || '',
      tanggal: item.tanggal ? item.tanggal.slice(0, 10) : new Date().toISOString().slice(0, 10),
      status: item.status || 'terbit'
    });
    setSelectedFile(null);
    setPreviewUrl(null);
    setExistingImage(item.gambar || null);
    setRemoveImage(false);
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type)) {
      toast.error('Format gambar harus JPG, PNG, atau WEBP');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 5MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (existingImage) {
      setRemoveImage(true);
      setExistingImage(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.isi.trim()) {
      toast.error('Judul dan isi berita wajib diisi');
      return;
    }

    setSaving(true);
    try {
      const data = new FormData();
      data.append('judul', formData.judul);
      data.append('isi', formData.isi);
      data.append('tanggal', formData.tanggal);
      data.append('status', formData.status);

      if (selectedFile) {
        data.append('gambar', selectedFile);
      } else if (removeImage) {
        data.append('remove_gambar', 'true');
      }

      if (editId) {
        await api.put(`/admin/news/${editId}`, data);
        toast.success('Berita berhasil diperbarui!');
      } else {
        await api.post('/admin/news', data);
        toast.success('Berita baru berhasil diterbitkan!');
      }

      setModalOpen(false);
      fetchNews();
    } catch (err) {
      console.error('Submit news error:', err);
      const errMsg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Gagal menyimpan berita';
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (confirm(`Yakin ingin menghapus berita "${title}"?`)) {
      try {
        await api.delete(`/admin/news/${id}`);
        toast.success('Berita berhasil dihapus');
        fetchNews();
      } catch (err) {
        console.error('Delete news error:', err);
        toast.error('Gagal menghapus berita');
      }
    }
  };

  const getImageSrc = (gambar) => {
    if (!gambar) return null;
    if (gambar.startsWith('http')) return gambar;
    if (gambar.startsWith('/')) return gambar;
    return `/uploads/${gambar}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Manajemen Berita Satgas</h2>
          <p className="text-xs text-slate-500">Publikasikan kabar terbaru, kerjasama BNN, dan siaran pers dengan foto kegiatan</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="btn-primary !py-2.5 !px-4 text-xs font-bold flex items-center gap-2 self-start sm:self-auto shadow-md"
        >
          <Plus className="w-4 h-4" /> Tulis Berita Baru
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200 font-semibold tracking-wider">
              <tr>
                <th className="py-3.5 px-4 w-20">Gambar</th>
                <th className="py-3.5 px-4">Judul Berita</th>
                <th className="py-3.5 px-4 w-32">Tanggal Rilis</th>
                <th className="py-3.5 px-4 w-28">Status</th>
                <th className="py-3.5 px-4 text-right w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {news.length > 0 ? (
                news.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      {item.gambar ? (
                        <img
                          src={getImageSrc(item.gambar)}
                          alt={item.judul}
                          className="w-14 h-11 object-cover rounded-lg border border-slate-200 shadow-xs"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.parentElement.innerHTML = '<div class="w-14 h-11 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 text-[10px]">Foto</div>';
                          }}
                        />
                      ) : (
                        <div className="w-14 h-11 bg-slate-100 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400">
                          <Image className="w-5 h-5 text-slate-300" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 max-w-md">
                      <div className="truncate">{item.judul}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {item.tanggal ? item.tanggal.slice(0, 10) : '-'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        item.status === 'terbit'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.status === 'terbit' ? 'Terbit' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(item)}
                        title="Edit Berita"
                        className="p-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id, item.judul)}
                        title="Hapus Berita"
                        className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Belum ada berita yang diterbitkan. Klik tombol "Tulis Berita Baru" untuk menambahkan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary">
                  <Newspaper className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {editId ? 'Edit Berita Satgas' : 'Tulis Berita Satgas Baru'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Judul */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Judul Berita <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Satgas Anti Narkoba Resmikan Posko Pengaduan Terpadu"
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="input-field !py-2.5 text-xs w-full"
                />
              </div>

              {/* Tanggal & Status Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Rilis <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.tanggal}
                    onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                    className="input-field !py-2 text-xs w-full"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Publikasi
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input-field !py-2 text-xs w-full"
                  >
                    <option value="terbit">Terbit (Publik)</option>
                    <option value="draft">Draft (Disimpan saja)</option>
                  </select>
                </div>
              </div>

              {/* Upload Gambar Berita */}
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Foto / Cover Berita</span>
                  <span className="text-[10px] font-normal text-slate-400">JPG, PNG, WEBP (Maks 5MB)</span>
                </label>

                {/* Preview Area jika ada gambar */}
                {(previewUrl || existingImage) ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 p-2 flex items-center gap-4">
                    <img
                      src={previewUrl || getImageSrc(existingImage)}
                      alt="Preview Cover"
                      className="w-28 h-20 object-cover rounded-xl border border-slate-200"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {selectedFile ? selectedFile.name : 'Gambar saat ini'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {selectedFile ? `${(selectedFile.size / 1024).toFixed(0)} KB` : 'Tersimpan di server'}
                      </p>
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="mt-2 text-[11px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus Foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 hover:border-secondary rounded-2xl p-4 text-center cursor-pointer transition bg-slate-50/50 hover:bg-slate-50"
                  >
                    <div className="w-10 h-10 rounded-full bg-secondary/10 text-secondary mx-auto flex items-center justify-center mb-2">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-700">
                      Klik untuk unggah foto berita
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Rasio 16:9 disarankan untuk tampilan terbaik
                    </p>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Isi Berita */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Isi Berita <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={6}
                  required
                  placeholder="Tulis narasi berita lengkap di sini..."
                  value={formData.isi}
                  onChange={(e) => setFormData({ ...formData, isi: e.target.value })}
                  className="textarea-field !py-2.5 text-xs w-full"
                />
                <p className="text-[10px] text-slate-400 mt-1">Dapat memuat teks narasi, kutipan siaran pers, dan paragraf kegiatan.</p>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary !py-2 !px-4 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary !py-2 !px-5 text-xs font-bold flex items-center gap-1.5 shadow-md"
                >
                  {saving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Simpan Berita
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
