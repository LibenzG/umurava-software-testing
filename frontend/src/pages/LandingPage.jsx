import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/client';
import { getCategories } from '../api/artisan.api';
import Avatar from '../components/common/Avatar';
import { 
  Search, 
  MapPin, 
  ShieldCheck, 
  Star, 
  Zap, 
  Wrench, 
  Hammer, 
  Scissors, 
  Paintbrush, 
  Flame, 
  ArrowRight,
  Briefcase
} from 'lucide-react';

const ICON_MAP = {
  Zap,
  Wrench,
  Hammer,
  Scissors,
  Paintbrush,
  Flame,
};

const DEFAULT_CATEGORY_CARDS = [
  { name: 'Electrical Installation', slug: 'electrical', icon: Zap, count: '6+ Pros', color: 'from-amber-500 to-amber-600' },
  { name: 'Plumbing & Drainage', slug: 'plumbing', icon: Wrench, count: '8+ Pros', color: 'from-blue-500 to-blue-600' },
  { name: 'Carpentry & Furniture', slug: 'carpentry', icon: Hammer, count: '5+ Pros', color: 'from-amber-700 to-amber-800' },
  { name: 'Tailoring & Fashion', slug: 'tailoring', icon: Scissors, count: '10+ Pros', color: 'from-rose-500 to-rose-600' },
  { name: 'House Painting', slug: 'painting', icon: Paintbrush, count: '7+ Pros', color: 'from-emerald-500 to-emerald-600' },
  { name: 'Welding & Metalwork', slug: 'welding', icon: Flame, count: '4+ Pros', color: 'from-slate-700 to-slate-800' },
];

const POPULAR_DISTRICTS = [
  'Gasabo', 'Kicukiro', 'Nyarugenge', 'Musanze', 'Huye', 'Rubavu', 'Rwamagana'
];

export default function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [healthStatus, setHealthStatus] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('Gasabo');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);
    const frameId = requestAnimationFrame(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => cancelAnimationFrame(frameId);
  }, [location.hash, location.key]);

  useEffect(() => {
    // Health check verification against backend
    api.get('/health')
      .then((res) => setHealthStatus(res))
      .catch((err) => console.log('Backend starting up...', err));

    // Load active categories from API
    getCategories()
      .then((res) => {
        if (res.success && res.data) {
          setCategories(res.data);
        }
      })
      .catch((err) => console.log('Categories load notice:', err.message));
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const queryParams = new URLSearchParams();
    if (selectedCategory) queryParams.set('category', selectedCategory);
    if (selectedDistrict) queryParams.set('district', selectedDistrict);
    if (searchKeyword.trim()) queryParams.set('search', searchKeyword.trim());
    navigate(`/search?${queryParams.toString()}`);
  };

  return (
    <div className="space-y-20 pb-20">
      {/* Backend Status Live Banner */}
      <div className="bg-rwanda-green/10 border-b border-rwanda-green/20 py-2.5 px-4 text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2 text-slate-700">
            <span className="flex h-2 w-2 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${healthStatus?.success ? 'bg-emerald-400' : 'bg-amber-400'} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${healthStatus?.success ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <span>
              <strong>System Status:</strong> {healthStatus?.success ? 'Backend API Connected & Healthy (Express + SQLite)' : 'Connecting to Backend on Port 5001...'}
            </span>
          </div>
          <div className="text-slate-500 font-medium">
            Software Testing Course Project • Kigali, Rwanda
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 md:pt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-rwanda-green text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-rwanda-green" />
              <span>Formalizing Rwanda's Skilled Artisan Workforce</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15] font-['Outfit']">
              Hire Kigali's Most <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rwanda-green to-rwanda-green-light">
                Trusted Artisans
              </span>{' '}
              with Confidence.
            </h1>

            <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
              Book certified electricians, master plumbers, tailors, and carpenters across all 30 Rwandan districts. Transparent pricing in RWF, verified credentials, and authentic client reviews.
            </p>

            {/* Quick Search Widget */}
            <form onSubmit={handleSearchSubmit} className="p-3 bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/80 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:gap-3">
              <div className="flex-1 flex items-center px-3 py-2 bg-slate-50 rounded-xl border border-slate-200/60">
                <Briefcase className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
                >
                  <option value="">All Trades / Skills...</option>
                  {(categories.length > 0 ? categories : DEFAULT_CATEGORY_CARDS).map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 flex items-center px-3 py-2 bg-slate-50 rounded-xl border border-slate-200/60">
                <MapPin className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
                >
                  <option value="">All 30 Districts...</option>
                  {POPULAR_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d} District
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-rwanda-green to-rwanda-green-light hover:brightness-105 text-white font-semibold text-sm shadow-md transition-transform active:scale-95"
              >
                <Search className="w-4 h-4 mr-1.5" />
                <span>Search</span>
              </button>
            </form>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/60">
              <div>
                <p className="text-2xl font-black text-slate-900 font-['Outfit']">100%</p>
                <p className="text-xs text-slate-500 font-medium">Vetted Credentials</p>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 font-['Outfit']">0%</p>
                <p className="text-xs text-slate-500 font-medium">Double Bookings</p>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 font-['Outfit']">RWF</p>
                <p className="text-xs text-slate-500 font-medium">Transparent Rates</p>
              </div>
            </div>
          </div>

          {/* Hero Visual Card Showcase */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-sm bg-white rounded-3xl p-6 shadow-2xl shadow-emerald-950/15 border border-slate-100">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center space-x-3">
                  <Avatar
                    src="/images/avatars/jean_luc_habimana.jpg"
                    name="Jean-Luc Habimana"
                    size="md"
                  />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Jean-Luc Habimana</h3>
                    <p className="text-xs text-slate-500">Electrician • Kimironko, Gasabo</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <ShieldCheck className="w-3 h-3 mr-0.5" /> VERIFIED
                </span>
              </div>

              <div className="py-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Hourly Rate</span>
                  <span className="font-bold text-slate-900">15,000 RWF / hr</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Experience</span>
                  <span className="font-semibold text-slate-700">6 Years</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Client Rating</span>
                  <div className="flex items-center text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-current mr-1" />
                    <span>4.9 (12 reviews)</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-600 italic">
                  "Completed full solar inverter and breaker panel installation neatly on schedule."
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">Available Today</span>
                <Link
                  to="/search?category=electrical"
                  className="px-3 py-1.5 rounded-lg bg-rwanda-green text-white text-xs font-semibold hover:brightness-105 transition-all"
                >
                  View Artisans
                </Link>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Categories Grid (Linked Directly to Search) */}
      <section id="categories" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <h2 className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
            Browse Artisans by Trade
          </h2>
          <p className="text-slate-600 text-sm">
            Every artisan on Umurava is verified with their National ID and vocational certifications.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {(categories.length > 0 ? categories : DEFAULT_CATEGORY_CARDS).map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Briefcase;
            return (
              <Link
                key={cat.slug}
                to={`/search?category=${cat.slug}`}
                className="group p-5 bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-950/5 transition-all text-center flex flex-col items-center justify-center space-y-3"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-rwanda-green-dark flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6 text-rwanda-yellow" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm group-hover:text-rwanda-green transition-colors">
                    {cat.name}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {cat._count?.artisanProfiles ? `${cat._count.artisanProfiles} Verified` : 'Explore'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="scroll-mt-20 bg-slate-900 text-white py-16 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 my-10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <span className="text-rwanda-yellow text-xs font-extrabold tracking-wider uppercase">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl font-extrabold font-['Outfit']">
              How Umurava Connects You
            </h2>
            <p className="text-slate-400 text-sm">
              From searching to final payment, every step is transparent and protected.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rwanda-green/30 text-rwanda-green-light flex items-center justify-center font-bold text-lg">
                1
              </div>
              <h3 className="font-bold text-base">Select & Filter</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Choose trade, Kigali district (Gasabo, Kicukiro, Nyarugenge), budget, and check previous customer ratings.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rwanda-yellow/20 text-rwanda-yellow flex items-center justify-center font-bold text-lg">
                2
              </div>
              <h3 className="font-bold text-base">Book a Time Slot</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Choose an available slot. Our backend transaction engine guarantees zero double bookings.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-lg">
                3
              </div>
              <h3 className="font-bold text-base">Job Execution</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Artisan accepts and executes the job. Chat in-app and track status progression in real-time.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-lg">
                4
              </div>
              <h3 className="font-bold text-base">Pay & Rate</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Settle payment via MTN MoMo, Airtel Money, or cash, and leave a genuine 1-5 star review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action for Artisans */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-rwanda-green to-rwanda-green-dark text-white p-8 sm:p-12 shadow-xl shadow-emerald-950/20 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-rwanda-yellow font-bold text-xs uppercase tracking-wider">
              Are you a skilled technician in Rwanda?
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-['Outfit']">
              Grow Your Business & Client Base on Umurava
            </h2>
            <p className="text-emerald-100 text-sm leading-relaxed">
              Create your verified profile, showcase your portfolio, set your own prices, and receive direct bookings with zero middlemen fees.
            </p>
          </div>
          <Link
            to="/register?role=ARTISAN"
            className="shrink-0 px-8 py-3.5 rounded-xl bg-rwanda-yellow text-slate-900 font-bold text-sm hover:brightness-105 active:scale-95 shadow-lg transition-all"
          >
            Register as an Artisan
          </Link>
        </div>
      </section>
    </div>
  );
}
