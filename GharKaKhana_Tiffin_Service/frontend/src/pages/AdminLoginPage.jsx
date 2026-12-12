import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminLogin(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#273a2b] px-4 py-20">
      <div className="mx-auto max-w-md border border-[#354b37] bg-white p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#354b37] text-[#f1c477]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <span className="mt-4 block text-[10px] font-bold uppercase tracking-[2.4px] text-[#c65d32]">
            RESTRICTED OWNER PORTAL
          </span>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-[#29251f]">
            Admin Dashboard Login
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-[#5c3d28]">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gharkakhana.in"
              className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#354b37]"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5c3d28]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="mt-1 w-full border border-[#ded8cd] px-3.5 py-2.5 text-xs outline-none focus:border-[#354b37]"
            />
          </div>

          {error && (
            <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#354b37] py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#253627]"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#eee9e0] pt-4 text-[11px] text-[#77736b]">
          <strong>Seeded Owner Account:</strong> <code>admin@gharkakhana.in</code> /{' '}
          <code>Admin@GharKaKhana2026</code>
        </div>
      </div>
    </div>
  );
}
