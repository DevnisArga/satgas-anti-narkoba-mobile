import { useState } from 'react';
import { 
  Search, Shield, Clock, CheckCircle2, AlertCircle, 
  FileText, MessageSquare, Printer, ArrowRight, CornerDownRight 
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function LacakLaporan() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      toast.error('Masukkan kode pelacakan.');
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const res = await api.get(`/track/${cleanCode}`);
      setReportData(res.data);
    } catch (err) {
      console.error('Track error:', err);
      setReportData(null);
      const errMsg = err.response?.data?.error || 'Kode pelacakan tidak ditemukan. Pastikan kode yang Anda masukkan benar.';
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      diterima: { label: 'Diterima', color: 'badge-diterima' },
      diverifikasi: { label: 'Diverifikasi', color: 'badge-diverifikasi' },
      ditindaklanjuti: { label: 'Ditindaklanjuti', color: 'badge-ditindaklanjuti' },
      selesai: { label: 'Selesai', color: 'badge-selesai' },
      ditolak: { label: 'Tidak Valid / Ditolak', color: 'badge-ditolak' },
    };
    const s = map[status] || { label: status, color: 'bg-slate-100 text-slate-700' };
    return <span className={`badge ${s.color} px-3 py-1 text-xs font-bold`}>{s.label}</span>;
  };

  const printProof = () => {
    window.print();
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <span className="text-xs uppercase tracking-widest text-secondary font-bold">Transparansi Penanganan</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">Lacak Status Penanganan Laporan</h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-lg mx-auto">
          Masukkan kode pelacakan unik (misal: <code className="bg-slate-100 px-2 py-0.5 rounded text-secondary font-mono text-xs">SATGAS-2026-XXXX</code>) untuk memeriksa pembaruan kasus Anda.
        </p>
      </div>

      {/* Input Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-100 mb-8">
        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Contoh: SATGAS-2026-8F42K9..."
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-field pl-12 uppercase font-mono tracking-wider font-semibold text-sm sm:text-base"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary !py-3 !px-8 whitespace-nowrap">
            {loading ? 'Mencari...' : 'Lacak Status'}
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </form>
      </div>

      {/* Hasil Pelacakan */}
      {searched && reportData && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl space-y-8 animate-fade-in print:shadow-none print:border-none">
          {/* Header Info */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
            <div>
              <span className="text-xs text-slate-400 block font-mono">Kode Tiket: {code.toUpperCase()}</span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Kategori: {reportData.kategori}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Lokasi: {reportData.lokasi} · Lapor: {new Date(reportData.tanggal_lapor).toLocaleDateString('id-ID')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {getStatusBadge(reportData.status)}
              <button
                onClick={printProof}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition print:hidden"
              >
                <Printer className="w-4 h-4" />
                Cetak Bukti
              </button>
            </div>
          </div>

          {/* Linimasa 4 Tahap (PRD §4 & FR-3) */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-6 flex items-center gap-2">
              <Clock className="w-4 h-4 text-secondary" />
              Linimasa Proses Penanganan
            </h3>

            <div className="relative pl-6 space-y-8 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {reportData.linimasa && reportData.linimasa.length > 0 ? (
                reportData.linimasa.map((item, idx) => (
                  <div key={idx} className="relative group">
                    {/* Dot */}
                    <div className="absolute -left-[27px] top-1 w-4 h-4 rounded-full bg-secondary border-2 border-white ring-4 ring-secondary/20 shadow" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm capitalize">{item.status}</span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.waktu).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-100 break-words [overflow-wrap:anywhere]">
                        {item.catatan || 'Status diperbarui oleh Satgas.'}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Belum ada linimasa catatan.</p>
              )}
            </div>
          </div>

          {/* Pesan Dua Arah (P1 - FR-3) */}
          {reportData.pesan && reportData.pesan.length > 0 && (
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-secondary" />
                Komunikasi dengan Satgas
              </h3>
              <div className="space-y-3">
                {reportData.pesan.map((msg, i) => (
                  <div key={i} className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 mb-1">
                      <Shield className="w-3.5 h-3.5 text-emerald-600" />
                      Pesan Resmi Satgas
                      <span className="text-[10px] text-emerald-600 font-normal">
                        ({new Date(msg.waktu).toLocaleString('id-ID')})
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                      {msg.pesan}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Catatan Privasi */}
          <div className="p-4 bg-slate-50 rounded-2xl text-[11px] text-slate-500 border border-slate-100">
            Catatan: Hanya informasi publik dan non-sensitif yang ditampilkan di halaman pelacakan ini. Seluruh identitas pelapor tetap terlindungi dan tersimpan secara terenkripsi.
          </div>
        </div>
      )}

      {/* Jika Tidak Ditemukan */}
      {searched && !reportData && !loading && (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Kode Tiket Tidak Ditemukan</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Pastikan kode pelacakan yang Anda masukkan sesuai persis dengan saat Anda mengirim laporan. Kode ini bersifat rahasia dan tidak dapat dipulihkan jika hilang.
          </p>
        </div>
      )}
    </div>
  );
}
