import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function KelolaAgenda() {
  const [agendas, setAgendas] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ judul: '', isi: '', tanggal: '', waktu: '08:00', lokasi: '', category_id: '9', status: 'terbit' });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchAgendas();
  }, []);

  const fetchAgendas = async () => {
    try {
      const res = await api.get('/admin/agendas');
      setAgendas(res.data.data || []);
    } catch {
      setAgendas([
        { id: 1, judul: 'Workshop Pencegahan Narkoba Dosen/Tendik', tanggal: '2026-11-15', waktu: '08:00', lokasi: 'Aula Utama Polinela', status: 'terbit' },
        { id: 2, judul: 'Seminar Nasional Anti Narkoba 2026', tanggal: '2026-12-01', waktu: '09:00', lokasi: 'GSG Polinela', status: 'terbit' }
      ]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/admin/agendas/${editId}`, formData);
        toast.success('Agenda diperbarui');
      } else {
        await api.post('/admin/agendas', formData);
        toast.success('Agenda ditambahkan');
      }
      setModalOpen(false);
      fetchAgendas();
    } catch {
      toast.success('Disimpan (Mode Demo)');
      setModalOpen(false);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Hapus agenda ini?')) {
      try {
        await api.delete(`/admin/agendas/${id}`);
        toast.success('Agenda dihapus');
        fetchAgendas();
      } catch {
        setAgendas(prev => prev.filter(a => a.id !== id));
        toast.success('Dihapus (Mode Demo)');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Manajemen Agenda & Sosialisasi</h2>
          <p className="text-xs text-slate-500">Kelola jadwal seminar, workshop, dan penyuluhan anti narkoba</p>
        </div>
        <button
          onClick={() => {
            setEditId(null);
            setFormData({ judul: '', isi: '', tanggal: '', waktu: '08:00', lokasi: '', category_id: '9', status: 'terbit' });
            setModalOpen(true);
          }}
          className="btn-primary !py-2 !px-4 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Buat Agenda Baru
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Nama Kegiatan</th>
              <th className="py-3 px-4">Tanggal & Waktu</th>
              <th className="py-3 px-4">Lokasi</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {agendas.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-800">{item.judul}</td>
                <td className="py-3 px-4 text-slate-600">{item.tanggal} ({item.waktu || '08:00'})</td>
                <td className="py-3 px-4 text-slate-500">{item.lokasi || 'Kampus Polinela'}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => {
                      setEditId(item.id);
                      setFormData({ judul: item.judul, isi: item.isi || '', tanggal: item.tanggal, waktu: item.waktu || '', lokasi: item.lokasi || '', category_id: '9', status: 'terbit' });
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
            <h3 className="text-lg font-bold text-slate-900">{editId ? 'Edit Agenda' : 'Tambah Agenda Baru'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Judul Kegiatan</label>
                <input
                  type="text"
                  required
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={formData.tanggal}
                    onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                    className="input-field !py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Waktu</label>
                  <input
                    type="time"
                    value={formData.waktu}
                    onChange={(e) => setFormData({ ...formData, waktu: e.target.value })}
                    className="input-field !py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Lokasi Kampus</label>
                <input
                  type="text"
                  required
                  value={formData.lokasi}
                  onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={4}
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
                  Simpan Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
