import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, BookOpen, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function KelolaEdukasi() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ judul: '', isi: '', category_id: '', status: 'terbit' });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchArticles();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories?tipe=edukasi');
      const cats = res.data.data || [];
      setCategories(cats);
      if (cats.length > 0 && !formData.category_id) {
        setFormData(prev => ({ ...prev, category_id: String(cats[0].id) }));
      }
    } catch (err) {
      console.error('Fetch categories error:', err);
    }
  };

  const fetchArticles = async () => {
    try {
      const res = await api.get('/admin/education');
      setArticles(res.data.data || []);
    } catch (err) {
      console.error('Fetch education articles error:', err);
      toast.error('Gagal memuat artikel edukasi dari database.');
      setArticles([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/admin/education/${editId}`, formData);
        toast.success('Artikel berhasil diperbarui!');
      } else {
        await api.post('/admin/education', formData);
        toast.success('Artikel baru berhasil diterbitkan!');
      }
      setModalOpen(false);
      setEditId(null);
      setFormData({ judul: '', isi: '', category_id: categories[0]?.id ? String(categories[0].id) : '', status: 'terbit' });
      fetchArticles();
    } catch (err) {
      console.error('Save education error:', err);
      const errMsg = err.response?.data?.error || 'Gagal menyimpan artikel ke database.';
      toast.error(errMsg);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Yakin ingin menghapus artikel ini?')) {
      try {
        await api.delete(`/admin/education/${id}`);
        toast.success('Artikel berhasil dihapus');
        fetchArticles();
      } catch (err) {
        console.error('Delete education error:', err);
        const errMsg = err.response?.data?.error || 'Gagal menghapus artikel.';
        toast.error(errMsg);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Manajemen Konten Edukasi</h2>
          <p className="text-xs text-slate-500">Kelola artikel edukasi dan pencegahan narkoba untuk sivitas</p>
        </div>
        <button
          onClick={() => {
            setEditId(null);
            setFormData({ judul: '', isi: '', category_id: '5', status: 'terbit' });
            setModalOpen(true);
          }}
          className="btn-primary !py-2 !px-4 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Tambah Artikel
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Judul Artikel</th>
              <th className="py-3 px-4">Kategori</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {articles.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-800">{item.judul}</td>
                <td className="py-3 px-4 text-slate-600">{item.kategori || 'Jenis Narkotika'}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    item.status === 'terbit' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => {
                      setEditId(item.id);
                      setFormData({ judul: item.judul, isi: item.isi || '', category_id: '5', status: item.status });
                      setModalOpen(true);
                    }}
                    className="p-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">{editId ? 'Edit Artikel' : 'Tambah Artikel Edukasi'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Judul Artikel</label>
                <input
                  type="text"
                  required
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="select-field !py-2 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nama}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Isi Artikel (Mendukung HTML)</label>
                <textarea
                  rows={6}
                  required
                  value={formData.isi}
                  onChange={(e) => setFormData({ ...formData, isi: e.target.value })}
                  className="textarea-field !py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary !py-2 !px-4 text-xs">
                  Batal
                </button>
                <button type="submit" className="btn-primary !py-2 !px-5 text-xs font-bold">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
