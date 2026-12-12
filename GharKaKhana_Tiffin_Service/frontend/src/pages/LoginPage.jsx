import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    dietaryPreference: 'Regular Home-style',
    referredByCode: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/account');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#f7f4ed] px-4 py-16">
      <div className="mx-auto max-w-md border border-[#e6e0d5] bg-white p-8 shadow-sm">
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            GHAR KA KHANA ACCOUNT
          </span>
          <h1 className="font-editorial mt-2 text-3xl font-bold text-[#29251f]">
            {mode === 'login' ? 'Welcome back home.' : 'Join our tiffin family.'}
          </h1>
        </div>

        <div className="mt-6 grid grid-cols-2 border border-[#e6e0d5] bg-[#f7f4ed] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-bold ${
              mode === 'login' ? 'bg-white text-[#29251f] shadow-xs' : 'text-[#77736b]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-xs font-bold ${
              mode === 'register' ? 'bg-white text-[#29251f] shadow-xs' : 'text-[#77736b]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Full Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Phone Number</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit WhatsApp / Mobile number"
                  className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
                />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold text-[#5c3d28]">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#5c3d28]">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#c65d32]"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Dietary Preference</label>
                <select
                  value={form.dietaryPreference}
                  onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
                  className="mt-1 w-full border border-[#ded8cd] bg-white px-3.5 py-2.5 text-xs"
                >
                  <option>Regular Home-style</option>
                  <option>Less Oil &amp; Light</option>
                  <option>Jain (No Onion, No Garlic)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5c3d28]">Referral Code (Optional)</label>
                <input
                  value={form.referredByCode}
                  onChange={(e) => setForm({ ...form, referredByCode: e.target.value })}
                  placeholder="Friend's referral code"
                  className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs uppercase outline-none focus:border-[#c65d32]"
                />
              </div>
            </>
          )}

          {error && (
            <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#354b37] py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#253627] disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In to Account'
              : 'Create Customer Account'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#eee9e0] pt-4 text-[11px] text-[#77736b]">
          <strong>Demo Customer Account:</strong> <code>ananya@example.com</code> / <code>Customer@123</code>
        </div>
      </div>
    </div>
  );
}
