import { Link } from 'react-router-dom';
import { Phone, IndianRupee, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#273a2b] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f1c477] text-sm font-bold text-[#273a2b]">
              GK
            </span>
            <span className="font-editorial text-xl font-bold leading-tight">
              Ghar Ka <span className="text-[#f1c477]">Khana</span>
              <small className="mt-0.5 block font-sans text-[9px] tracking-[2px] text-[#b7c1b5]">
                HOMEMADE WITH HEART
              </small>
            </span>
          </Link>
          <p className="mt-4 text-xs leading-relaxed text-[#c5cec2]">
            Freshly cooked homemade food & hygienic daily tiffins crafted for students, working professionals, and families across Noida & Greater Noida.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#f1c477]">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-xs text-[#dce4d9]">
            <li><Link to="/menu" className="hover:text-[#f1c477]">Full Food Menu</Link></li>
            <li><Link to="/tiffin-plans" className="hover:text-[#f1c477]">Tiffin Subscriptions</Link></li>
            <li><Link to="/account" className="hover:text-[#f1c477]">Order Tracking & Account</Link></li>
            <li><Link to="/admin/login" className="hover:text-[#f1c477]">Business Owner Admin Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#f1c477]">Service Regions</h4>
          <ul className="mt-4 space-y-2 text-xs text-[#dce4d9]">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f1c477]" />
              <span>Greater Noida: Alpha, Beta, Gamma, Delta, Pari Chowk & Knowledge Park</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f1c477]" />
              <span>Noida: Sectors 18, 62, 63, 75, 76, 137 & 142</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#f1c477]">Order & UPI Desk</h4>
          <ul className="mt-4 space-y-3 text-xs text-[#dce4d9]">
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#f1c477]" />
              <a href="https://wa.me/919955303969" target="_blank" rel="noreferrer" className="hover:text-[#f1c477]">
                WhatsApp: +91 99553 03969
              </a>
            </li>
            <li className="flex items-center gap-2">
              <IndianRupee className="h-3.5 w-3.5 text-[#f1c477]" />
              <span>UPI ID: connect@9955303969</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-6 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-[11px] text-[#b7c1b5] sm:flex-row">
          <span>© {new Date().getFullYear()} Ghar Ka Khana. All rights reserved.</span>
          <span>Everyday comfort, served fresh in Noida & Greater Noida.</span>
        </div>
      </div>
    </footer>
  );
}
