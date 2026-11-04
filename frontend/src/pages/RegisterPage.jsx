import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import {
  Hammer,
  User,
  Wrench,
  Mail,
  Lock,
  Phone,
  MapPin,
  Briefcase,
  Coins,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff
} from 'lucide-react';

const RWANDA_DISTRICTS = [
  'Gasabo', 'Kicukiro', 'Nyarugenge',
  'Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo',
  'Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango',
  'Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana',
  'Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const initialRole = searchParams.get('role') === 'ARTISAN' ? 'ARTISAN' : 'CLIENT';
  const [role, setRole] = useState(initialRole);
  const [categories, setCategories] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    // Artisan specific
    categoryId: '',
    district: 'Gasabo',
    sector: '',
    address: '',
    bio: '',
    yearsOfExperience: 2,
    priceType: 'HOURLY',
    startingPrice: 15000,
    nationalIdNumber: '',
  });

  // Fetch available categories from backend API
  useEffect(() => {
    api.get('/categories')
      .then((res) => {
        if (res.success && res.data) {
          setCategories(res.data);
          if (res.data.length > 0) {
            setFormData((prev) => ({ ...prev, categoryId: prev.categoryId || res.data[0].id }));
          }
        }
      })
      .catch((err) => console.log('Categories load notice:', err.message));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
    setErrorMessage('');
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setFieldErrors({});
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    // Client-side password confirmation check
    if (formData.password !== formData.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match' });
      return;
    }

    setLoading(true);

    const payload = {
      role,
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
    };

    if (role === 'ARTISAN') {
      payload.categoryId = formData.categoryId;
      payload.district = formData.district;
      payload.sector = formData.sector;
      payload.address = formData.address;
      payload.bio = formData.bio;
      payload.yearsOfExperience = Number(formData.yearsOfExperience) || 0;
      payload.priceType = formData.priceType;
      payload.startingPrice = Number(formData.startingPrice) || 0;
      if (formData.nationalIdNumber) {
        payload.nationalIdNumber = formData.nationalIdNumber;
      }
    }

    try {
      const response = await api.post('/auth/register', payload);
      if (response.success && response.data) {
        const { token, user } = response.data;
        const redirectUrl = login(token, user);
        navigate(redirectUrl, { replace: true });
      }
    } catch (err) {
      if (err.errors && Array.isArray(err.errors)) {
        const mappedErrors = {};
        err.errors.forEach((item) => {
          mappedErrors[item.field] = item.message;
        });
        setFieldErrors(mappedErrors);
      }
      setErrorMessage(err.message || 'Registration failed. Please check the form.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center space-y-3">
        <Link to="/" className="inline-flex items-center space-x-2.5 group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rwanda-green to-rwanda-green-dark flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
            <Hammer className="w-6 h-6 text-rwanda-yellow" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-slate-900 font-['Outfit']">
            UMURAVA
          </span>
        </Link>
        <h1 className="text-3xl font-extrabold text-slate-900 font-['Outfit']">
          Create Your Umurava Account
        </h1>
        <p className="text-sm text-slate-600">
          Join Kigali's community network for skilled labor and artisan bookings.
        </p>

        {/* Role Selection Tabs */}
        <div className="pt-2 max-w-sm mx-auto">
          <div className="grid grid-cols-2 p-1.5 bg-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => handleRoleChange('CLIENT')}
              className={`flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold transition-all ${
                role === 'CLIENT'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-blue-600" />
              <span>I am a Client</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('ARTISAN')}
              className={`flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold transition-all ${
                role === 'ARTISAN'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="w-4 h-4 text-emerald-600" />
              <span>I am an Artisan</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-slate-200/60 rounded-3xl border border-slate-200/80 space-y-6">
          
          {/* Top Notice for Artisans */}
          {role === 'ARTISAN' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start space-x-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Artisan Verification Notice</span>
                <p className="text-emerald-800 text-[11px] mt-0.5 leading-relaxed">
                  Your profile will be created with <span className="font-semibold underline">Pending Verification</span>. You can upload certificates and portfolio work after signing in for Admin review.
                </p>
              </div>
            </div>
          )}

          {/* Error Message Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Registration Issue</span>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Common Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Jean-Luc Habimana"
                  required
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.fullName ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                  } outline-none transition-all`}
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Rwandan Phone *
                </label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="0788123456 or +250..."
                  required
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.phone ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                  } outline-none transition-all`}
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@domain.com"
                required
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                  fieldErrors.email ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                } outline-none transition-all`}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 8 chars, letter + number"
                    required
                    className={`w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border ${
                      fieldErrors.password ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                    } outline-none transition-all`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Confirm Password *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  required
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.confirmPassword ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                  } outline-none transition-all`}
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* ARTISAN CONDITIONAL FIELDS */}
            {role === 'ARTISAN' && (
              <div className="pt-4 border-t border-slate-200/80 space-y-4">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 uppercase tracking-wider font-['Outfit']">
                  <Briefcase className="w-4 h-4 text-rwanda-yellow" />
                  <span>Trade & Experience Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Primary Trade / Category *
                    </label>
                    <select
                      name="categoryId"
                      value={formData.categoryId}
                      onChange={handleChange}
                      required
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none bg-white"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categoryId && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.categoryId}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Years of Experience *
                    </label>
                    <input
                      type="number"
                      name="yearsOfExperience"
                      min="0"
                      max="50"
                      value={formData.yearsOfExperience}
                      onChange={handleChange}
                      required
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      District (Rwanda) *
                    </label>
                    <select
                      name="district"
                      value={formData.district}
                      onChange={handleChange}
                      required
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none bg-white"
                    >
                      {RWANDA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Sector *
                    </label>
                    <input
                      type="text"
                      name="sector"
                      value={formData.sector}
                      onChange={handleChange}
                      placeholder="e.g. Kimironko, Remera"
                      required
                      className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                        fieldErrors.sector ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                      } outline-none`}
                    />
                    {fieldErrors.sector && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.sector}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Pricing Model *
                    </label>
                    <select
                      name="priceType"
                      value={formData.priceType}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none bg-white"
                    >
                      <option value="HOURLY">Hourly Rate (RWF / hr)</option>
                      <option value="FIXED">Fixed Rate (RWF / project)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Starting Price (RWF) *
                    </label>
                    <input
                      type="number"
                      step="500"
                      name="startingPrice"
                      value={formData.startingPrice}
                      onChange={handleChange}
                      required
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    National ID Number (16 Digits)
                  </label>
                  <input
                    type="text"
                    name="nationalIdNumber"
                    maxLength="16"
                    value={formData.nationalIdNumber}
                    onChange={handleChange}
                    placeholder="1199XXXXXXXXXXXX (optional for registration, required for verification)"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border ${
                      fieldErrors.nationalIdNumber ? 'border-red-400' : 'border-slate-300 focus:border-rwanda-green'
                    } outline-none`}
                  />
                  {fieldErrors.nationalIdNumber && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.nationalIdNumber}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Short Bio & Expertise Description
                  </label>
                  <textarea
                    name="bio"
                    rows="2"
                    value={formData.bio}
                    onChange={handleChange}
                    placeholder="Briefly describe your trade skills, tools, and past projects..."
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-rwanda-green outline-none"
                  ></textarea>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 inline-flex items-center justify-center px-4 py-3 rounded-xl bg-gradient-to-r from-rwanda-green to-rwanda-green-light hover:brightness-105 active:scale-95 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Creating Account...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <span>Register as {role === 'ARTISAN' ? 'Artisan' : 'Client'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
            Already registered on Umurava?{' '}
            <Link to="/login" className="font-bold text-rwanda-green hover:underline">
              Sign In here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
