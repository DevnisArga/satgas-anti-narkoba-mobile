import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Users, ShieldCheck, Key } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function KelolaUsers() {
  const [users, setUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ nama: '', email: '', password: '', role: 'admin' });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.data || []);
    } catch (err) {
      console.error('Fetch users error:', err);
      toast.error('Gagal memuat daftar pengguna dari database.');
      setUsers([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', formData);
      toast.success('Pengguna baru berhasil didaftarkan');
      setModalOpen(false);
      setFormData({ nama: '', email: '', password: '', role: 'admin' });
      fetchUsers();
    } catch (err) {
      console.error('Create user error:', err);
      const errMsg = err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Gagal mendaftarkan akun.';
      toast.error(errMsg);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Hapus akun petugas ini?')) {
      try {
        await api.delete(`/admin/users/${id}`);
        toast.success('Pengguna berhasil dihapus');
        fetchUsers();
      } catch (err) {
        console.error('Delete user error:', err);
        const errMsg = err.response?.data?.error || 'Gagal menghapus akun.';
        toast.error(errMsg);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Kelola Akun Satgas (RBAC)</h2>
          <p className="text-xs text-slate-500">Super Admin dapat menambah atau menonaktifkan akun staf Satgas</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="btn-primary !py-2 !px-4 text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Tambah Akun Petugas
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Nama Lengkap</th>
              <th className="py-3 px-4">Email Satgas</th>
              <th className="py-3 px-4">Hak Akses (Role)</th>
              <th className="py-3 px-4">Status Akun</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-bold text-slate-800">{item.nama}</td>
                <td className="py-3 px-4 text-slate-600">{item.email}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    item.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {item.role === 'super_admin' ? 'Ketua / Super Admin' : 'Anggota Verifikator'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                    Aktif
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  {item.role !== 'super_admin' && (
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Tambah Akun Petugas Satgas</h3>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Petugas</label>
                <input
                  type="text"
                  required
                  placeholder="Nama lengkap & gelar"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Resmi Polinela</label>
                <input
                  type="email"
                  required
                  placeholder="petugas@satgas.polinela.ac.id"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Kata Sandi Baru (Min. 8 Karakter)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field !py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Role / Peran Otorisasi</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="select-field !py-2 text-xs"
                >
                  <option value="admin">Admin Satgas (Verifikator & Penindak Lanjut)</option>
                  <option value="super_admin">Super Admin (Penanggung Jawab)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary !py-2 !px-4 text-xs">
                  Batal
                </button>
                <button type="submit" className="btn-primary !py-2 !px-5 text-xs font-bold">
                  Daftarkan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
