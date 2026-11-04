import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { searchArtisans, getCategories } from '../api/artisan.api';
import Avatar from '../components/common/Avatar';
import { 
  Search, 
  MapPin, 
  Star, 
  Briefcase, 
  Coins, 
  Clock, 
  Filter, 
  X, 
  SlidersHorizontal, 
  ShieldCheck, 
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw
} from 'lucide-react';

const ALL_DISTRICTS = [
  'Gasabo', 'Kicukiro', 'Nyarugenge',
  'Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo',
  'Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango',
  'Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana',
  'Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'
];

export default function ArtisanSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL Query States
  const categoryParam = searchParams.get('category') || '';
  const districtParam = searchParams.get('district') || '';
  const searchParam = searchParams.get('search') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';
  const minRatingParam = searchParams.get('minRating') || '';
  const sortByParam = searchParams.get('sortBy') || 'rating';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);

  // Component States
  const [categories, setCategories] = useState([]);
  const [artisans, setArtisans] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Local input for debounced/keyword typing
  const [keywordInput, setKeywordInput] = useState(searchParam);

  // Load Categories once
  useEffect(() => {
    getCategories()
      .then((res) => {
        if (res.success && res.data) setCategories(res.data);
      })
      .catch((err) => console.log('Category fetch notice:', err.message));
  }, []);

  // Fetch Artisans whenever URL search parameters change
  useEffect(() => {
    setLoading(true);
    const params = {
      category: categoryParam || undefined,
      district: districtParam || undefined,
      search: searchParam || undefined,
      minPrice: minPriceParam || undefined,
      maxPrice: maxPriceParam || undefined,
      minRating: minRatingParam || undefined,
      sortBy: sortByParam,
      page: pageParam,
      limit: 9,
    };

    searchArtisans(params)
      .then((res) => {
        if (res.success && res.data) {
          setArtisans(res.data.artisans || []);
          setPagination(res.data.pagination || { total: 0, page: 1, limit: 9, totalPages: 1 });
        }
      })
      .catch((err) => {
        console.error('Failed to load artisans:', err);
        setArtisans([]);
      })
      .finally(() => setLoading(false));
  }, [categoryParam, districtParam, searchParam, minPriceParam, maxPriceParam, minRatingParam, sortByParam, pageParam]);

  // Helper to update individual URL query param
  const updateQuery = (key, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value !== undefined && value !== null && value !== '') {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    // Reset to page 1 on filter changes
    if (key !== 'page') {
      nextParams.set('page', '1');
    }
    setSearchParams(nextParams);
  };

  const resetFilters = () => {
    setKeywordInput('');
    setSearchParams(new URLSearchParams());
  };

  const handleKeywordSubmit = (e) => {
    e.preventDefault();
    updateQuery('search', keywordInput.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Search Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-rwanda-green text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Rwandan Artisans</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
            Browse Skilled Artisans
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {loading ? 'Finding certified professionals...' : `Showing ${pagination.total} verified pros available in Rwanda`}
          </p>
        </div>

        {/* Sort and Mobile Filter Button */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="md:hidden inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 shadow-xs"
          >
            <SlidersHorizontal className="w-4 h-4 text-rwanda-green" />
            <span>Filters</span>
          </button>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-500 font-medium hidden sm:inline">Sort by:</span>
            <select
              value={sortByParam}
              onChange={(e) => updateQuery('sortBy', e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 outline-none focus:border-rwanda-green shadow-xs"
            >
              <option value="rating">Highest Client Rating</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="experience">Most Experienced</option>
              <option value="newest">Recently Joined</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* ==========================================
            FILTER SIDEBAR (Desktop + Mobile Drawer)
           ========================================== */}
        <aside
          className={`md:col-span-4 lg:col-span-3 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 ${
            mobileFilterOpen ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-rwanda-green" />
              <h2 className="font-bold text-slate-900 text-sm font-['Outfit']">Filters</h2>
            </div>
            {(categoryParam || districtParam || searchParam || minPriceParam || maxPriceParam || minRatingParam) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] text-red-600 hover:underline flex items-center space-x-1 font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Keyword Search Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Search by Keyword
            </label>
            <form onSubmit={handleKeywordSubmit} className="relative">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Name or specialty..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            </form>
          </div>

          {/* Trade Category Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Trade Category
            </label>
            <select
              value={categoryParam}
              onChange={(e) => updateQuery('category', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rwanda-green outline-none bg-white font-medium"
            >
              <option value="">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* District Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              District (Rwanda)
            </label>
            <select
              value={districtParam}
              onChange={(e) => updateQuery('district', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rwanda-green outline-none bg-white font-medium"
            >
              <option value="">All 30 Districts</option>
              {ALL_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range Filter (in RWF) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Price Range (RWF)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min RWF"
                value={minPriceParam}
                onChange={(e) => updateQuery('minPrice', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
              />
              <input
                type="number"
                placeholder="Max RWF"
                value={maxPriceParam}
                onChange={(e) => updateQuery('maxPrice', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
              />
            </div>
          </div>

          {/* Minimum Rating */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Minimum Rating
            </label>
            <div className="space-y-1.5 text-xs">
              {[
                { label: 'Any Rating', val: '' },
                { label: '4.8★ & above', val: '4.8' },
                { label: '4.5★ & above', val: '4.5' },
                { label: '4.0★ & above', val: '4.0' },
              ].map((r) => (
                <label key={r.val} className="flex items-center space-x-2 cursor-pointer text-slate-700 hover:text-slate-900">
                  <input
                    type="radio"
                    name="ratingFilter"
                    checked={minRatingParam === r.val}
                    onChange={() => updateQuery('minRating', r.val)}
                    className="text-rwanda-green focus:ring-rwanda-green"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* ==========================================
            ARTISAN RESULTS SECTION
           ========================================== */}
        <div className="md:col-span-8 lg:col-span-9 space-y-6">
          
          {/* Active Filter Chips */}
          {(categoryParam || districtParam || searchParam || minPriceParam || maxPriceParam || minRatingParam) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold">Active filters:</span>
              {searchParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-medium">
                  Keyword: "{searchParam}"
                  <button onClick={() => { setKeywordInput(''); updateQuery('search', ''); }} className="ml-1.5 text-slate-500 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {categoryParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                  Category: {categoryParam}
                  <button onClick={() => updateQuery('category', '')} className="ml-1.5 text-emerald-600 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {districtParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-medium">
                  District: {districtParam}
                  <button onClick={() => updateQuery('district', '')} className="ml-1.5 text-blue-600 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {minPriceParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-medium">
                  Min: {Number(minPriceParam).toLocaleString()} RWF
                  <button onClick={() => updateQuery('minPrice', '')} className="ml-1.5 text-amber-600 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {maxPriceParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-medium">
                  Max: {Number(maxPriceParam).toLocaleString()} RWF
                  <button onClick={() => updateQuery('maxPrice', '')} className="ml-1.5 text-amber-600 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
              {minRatingParam && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-800 font-medium">
                  {minRatingParam}★+
                  <button onClick={() => updateQuery('minRating', '')} className="ml-1.5 text-yellow-600 hover:text-red-600"><X className="w-3 h-3" /></button>
                </span>
              )}
            </div>
          )}

          {/* Loading Skeletons */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="p-6 bg-white rounded-3xl border border-slate-200/80 space-y-4 animate-pulse">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-slate-200 rounded-2xl"></div>
                    <div className="space-y-1.5 flex-1">
                      <div className="w-3/4 h-3.5 bg-slate-200 rounded"></div>
                      <div className="w-1/2 h-2.5 bg-slate-200 rounded"></div>
                    </div>
                  </div>
                  <div className="w-full h-12 bg-slate-100 rounded-xl"></div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="w-1/3 h-4 bg-slate-200 rounded"></div>
                    <div className="w-1/4 h-7 bg-slate-200 rounded-lg"></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && artisans.length === 0 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold font-['Outfit'] text-slate-900">
                No Verified Artisans Found
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                We couldn't find any approved artisans matching your specific filter combination. Try clearing some filters or searching across another district.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-rwanda-green text-white text-xs font-semibold hover:brightness-105 transition-all shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset All Filters</span>
              </button>
            </div>
          )}

          {/* Artisan Cards Grid */}
          {!loading && artisans.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {artisans.map((artisan) => (
                <div
                  key={artisan.id}
                  className="group bg-white rounded-3xl border border-slate-200/80 hover:border-emerald-500/40 p-6 flex flex-col justify-between shadow-xs hover:shadow-xl hover:shadow-emerald-950/5 transition-all duration-300"
                >
                  <div className="space-y-4">
                    {/* Header: Photo + Name + Verified Badge */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar
                          src={artisan.user?.avatarUrl}
                          name={artisan.user?.fullName}
                          size="md"
                          className="w-13 h-13 group-hover:scale-105 transition-transform"
                        />
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm group-hover:text-rwanda-green transition-colors">
                            {artisan.user?.fullName}
                          </h3>
                          <div className="flex items-center text-xs text-slate-500 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
                            <span>{artisan.district}, {artisan.sector}</span>
                          </div>
                        </div>
                      </div>

                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                        <ShieldCheck className="w-3 h-3 mr-0.5" /> VERIFIED
                      </span>
                    </div>

                    {/* Trade Category Pill & Experience */}
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-700">
                        {artisan.category?.name}
                      </span>
                      <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium">
                        {artisan.yearsOfExperience} yrs exp
                      </span>
                    </div>

                    {/* Bio snippet */}
                    {artisan.bio && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed italic">
                        "{artisan.bio}"
                      </p>
                    )}

                    {/* Portfolio Thumbs preview */}
                    {artisan.portfolioImages?.length > 0 && (
                      <div className="flex items-center space-x-2 pt-1">
                        {artisan.portfolioImages.slice(0, 3).map((img) => (
                          <img
                            key={img.id}
                            src={img.imageUrl}
                            alt={img.title || 'Work'}
                            className="w-14 h-10 rounded-lg object-cover border border-slate-200"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer: Rating, Starting Price, and Action */}
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-1 text-xs">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="font-extrabold text-slate-900">
                          {artisan.averageRating ? artisan.averageRating.toFixed(1) : '5.0'}
                        </span>
                        <span className="text-slate-400">({artisan.totalReviews || 0})</span>
                      </div>
                      <div className="text-xs font-black text-slate-900 font-['Outfit'] mt-0.5">
                        {artisan.startingPrice ? `${artisan.startingPrice.toLocaleString()} RWF` : 'Inquire'}
                        <span className="text-[10px] text-slate-400 font-normal ml-0.5">
                          {artisan.priceType === 'HOURLY' ? '/ hr' : ' fixed'}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/artisans/${artisan.id}`}
                      className="inline-flex items-center space-x-1 px-3.5 py-2 rounded-xl bg-rwanda-green hover:brightness-105 text-white text-xs font-semibold shadow-xs transition-transform active:scale-95"
                    >
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {!loading && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center space-x-3 pt-6 border-t border-slate-200/80">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateQuery('page', pagination.page - 1)}
                className="p-2 rounded-xl border border-slate-300 bg-white text-slate-600 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <span className="text-xs font-bold text-slate-700">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateQuery('page', pagination.page + 1)}
                className="p-2 rounded-xl border border-slate-300 bg-white text-slate-600 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
