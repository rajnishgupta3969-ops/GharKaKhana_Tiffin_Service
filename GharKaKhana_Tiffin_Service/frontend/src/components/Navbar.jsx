import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, ShieldCheck, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const { count, setDrawerOpen } = useCart();

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#c65d32]' : 'text-[#55514a] hover:text-[#c65d32]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#eee9e0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#354b37] text-sm font-bold tracking-wider text-white">
            GK
          </span>
          <span className="font-editorial text-xl font-bold leading-tight text-[#29251f]">
            Ghar Ka <span className="text-[#c65d32]">Khana</span>
            <small className="mt-0.5 block font-sans text-[9px] font-semibold tracking-[2px] text-[#8a847a]">
              HOMEMADE WITH HEART
            </small>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/menu" className={linkClass}>
            Our Menu
          </NavLink>
          <NavLink to="/tiffin-plans" className={linkClass}>
            Tiffin Plans
          </NavLink>
          <a href="/#delivery" className="text-sm font-medium text-[#55514a] transition-colors hover:text-[#c65d32]">
            Delivery Areas
          </a>
          <a href="/#contact" className="text-sm font-medium text-[#55514a] transition-colors hover:text-[#c65d32]">
            Contact
          </a>
          {isAdmin && (
            <NavLink
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f4ed] px-3 py-1.5 text-xs font-semibold text-[#354b37] ring-1 ring-[#354b37]/20 hover:bg-[#354b37] hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <Link
              to="/account"
              className="hidden items-center gap-2 rounded-full border border-[#e6e0d5] bg-[#f7f4ed] px-3.5 py-2 text-xs font-semibold text-[#29251f] transition hover:border-[#c65d32] sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 text-[#c65d32]" />
              <span>{user.name.split(' ')[0]}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden rounded-full border border-[#e6e0d5] px-4 py-2 text-xs font-semibold text-[#29251f] transition hover:border-[#c65d32] hover:text-[#c65d32] sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 bg-[#c65d32] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#a64a24]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Meal Box</span>
            {count > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#f1c477] px-1 text-[11px] font-bold text-[#29251f]">
                {count}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#e6e0d5] text-[#29251f] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#eee9e0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" onClick={() => setMobileOpen(false)} className={linkClass}>
              Home
            </NavLink>
            <NavLink to="/menu" onClick={() => setMobileOpen(false)} className={linkClass}>
              Our Menu
            </NavLink>
            <NavLink to="/tiffin-plans" onClick={() => setMobileOpen(false)} className={linkClass}>
              Tiffin Plans
            </NavLink>
            <Link
              to={user ? '/account' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#29251f]"
            >
              <Heart className="h-4 w-4 text-[#c65d32]" />
              {user ? `My Account (${user.name.split(' ')[0]})` : 'Sign In / Register'}
            </Link>
            <Link
              to={isAdmin ? '/admin' : '/admin/login'}
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#354b37]"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
