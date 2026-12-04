import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, ChevronRight, Tag } from 'lucide-react';
import api from '../../lib/api';

const defaultCategories = [
  'Semua Kategori',
  'Jenis Narkotika',
  'Pencegahan Dini',
  'Regulasi & Hukum'
];

export default function Edukasi() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState(['Semua Kategori']);
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEducation();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories?tipe=edukasi');
      const cats = res.data.data || [];
      if (cats.length > 0) {
        setCategories(['Semua Kategori', ...cats.map(c => c.nama)]);
      }
    } catch (err) {
      console.error('Fetch categories error:', err);
    }
  };

  const fetchEducation = async () => {
    try {
      const res = await api.get('/education?limit=20');
      setArticles(res.data.data || []);
    } catch (err) {
      console.error('Fetch edu error:', err);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = articles.filter(a => {
    const matchCat = selectedCategory === 'Semua Kategori' || a.kategori === selectedCategory;
    const matchSearch = a.judul.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs uppercase tracking-widest text-secondary font-bold">FR-4 Pusat Informasi</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">Edukasi Bahaya Narkoba</h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base">
          Materi ilmiah dan edukatif seputar jenis zat terlarang, pencegahan di kampus, dan regulasi hukum terkini.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        {/* Categories Pills */}
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-secondary text-white shadow'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari artikel..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-secondary"
          />
        </div>
      </div>

      {/* Grid Articles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filtered.map(article => (
          <div key={article.id} className="card p-6 flex flex-col justify-between hover:shadow-lg transition">
            <div>
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-secondary/10 text-secondary text-xs font-semibold rounded-full mb-4">
                <Tag className="w-3 h-3" />
                {article.kategori || 'Edukasi'}
              </span>
              <h3 className="text-lg font-bold text-slate-900 mb-3 line-clamp-2 hover:text-secondary">
                {article.judul}
              </h3>
              <div 
                className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-6" 
                dangerouslySetInnerHTML={{ __html: article.isi }} 
              />
            </div>

            <Link
              to={`/edukasi/${article.slug}`}
              className="btn-primary !py-2.5 !px-4 text-xs font-semibold self-start"
            >
              Baca Selengkapnya
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
