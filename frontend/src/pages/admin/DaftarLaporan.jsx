import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Search, Filter, Eye, ChevronLeft, ChevronRight, 
  FileSpreadsheet, ShieldAlert 
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function DaftarLaporan() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('');

  useEffect(() => {
    fetchReports();
  }, [statusFilter, sourceFilter, urgencyFilter]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (sourceFilter) params.append('source', sourceFilter);
      if (urgencyFilter) params.append('urgency', urgencyFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/admin/reports?${params.toString()}`);
      setReports(res.data.data || []);
    } catch (err) {
      console.error('Fetch reports error:', err);
      toast.error('Gagal memuat antrean laporan dari database.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReports();
  };

  const handleExportCSV = () => {
    toast.success('Mengunduh rekapitulasi data laporan...');
    const header = "ID,Kategori,Sumber,Mode,Lokasi,Tanggal,Urgensi,Status\n";
    const rows = reports.map(r => 
      `"${r.id}","${r.kategori}","${r.source}","${r.mode}","${r.location}","${r.incident_date}","${r.urgency}","${r.status}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Rekap_Laporan_Satgas_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Manajemen Antrean Laporan</h2>
          <p className="text-xs text-slate-500 mt-0.5">Kelola verifikasi, penugasan, dan status penanganan kasus</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="btn-secondary !py-2.5 !px-4 text-xs font-bold self-start flex items-center gap-2 border-slate-300"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Ekspor Rekap Data (.CSV)
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari deskripsi atau lokasi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-secondary"
            />
          </div>
          <button type="submit" className="btn-primary !py-2 !px-5 text-xs font-bold">
            Cari
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-600">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none"
          >
            <option value="">Semua Status</option>
            <option value="diterima">Diterima (Baru)</option>
            <option value="diverifikasi">Diverifikasi</option>
            <option value="ditindaklanjuti">Ditindaklanjuti</option>
            <option value="selesai">Selesai</option>
            <option value="ditolak">Ditolak</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none"
          >
            <option value="">Semua Sumber</option>
            <option value="internal">Internal (Kampus)</option>
            <option value="eksternal">Eksternal (Polisi/BNN)</option>
          </select>

          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none"
          >
            <option value="">Semua Urgensi</option>
            <option value="tinggi">Urgensi Tinggi</option>
            <option value="sedang">Urgensi Sedang</option>
            <option value="rendah">Urgensi Rendah</option>
          </select>

          {(statusFilter || sourceFilter || urgencyFilter || search) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setSourceFilter('');
                setUrgencyFilter('');
                setSearch('');
              }}
              className="text-red-500 hover:underline font-semibold ml-auto"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Table Data */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Tiket</th>
                <th className="py-3 px-4">Kategori Perkara</th>
                <th className="py-3 px-4">Sumber / Mode</th>
                <th className="py-3 px-4">Lokasi & Tanggal</th>
                <th className="py-3 px-4">Urgensi</th>
                <th className="py-3 px-4">Penugasan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">#{item.id}</td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">{item.kategori}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-0.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.source === 'eksternal' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {item.source === 'eksternal' ? 'Eksternal' : 'Internal'}
                      </span>
                      <span className="block text-[11px] text-slate-400 capitalize">{item.mode}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-800 block truncate max-w-[180px]">{item.location}</span>
                    <span className="text-[10px] text-slate-400">{item.incident_date}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.urgency === 'tinggi' 
                        ? 'bg-red-100 text-red-700 ring-1 ring-red-200' 
                        : item.urgency === 'sedang' 
                          ? 'bg-amber-100 text-amber-700' 
                          : 'bg-slate-100 text-slate-600'
                    }`}>
                      {item.urgency || 'sedang'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-medium">
                    {item.assigned_name || '—'}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`badge badge-${item.status}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Link
                      to={`/admin/laporan/${item.id}`}
                      className="px-3 py-1.5 bg-secondary text-white rounded-lg font-bold hover:bg-secondary/90 transition inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
