import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import { ProtectedAdminRoute, ProtectedCustomerRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import TiffinPlansPage from './pages/TiffinPlansPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import AccountPage from './pages/AccountPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function CustomerShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <CartDrawer />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<CustomerShell><HomePage /></CustomerShell>} />
            <Route path="/menu" element={<CustomerShell><MenuPage /></CustomerShell>} />
            <Route path="/tiffin-plans" element={<CustomerShell><TiffinPlansPage /></CustomerShell>} />
            <Route path="/checkout" element={<CustomerShell><CheckoutPage /></CustomerShell>} />
            <Route path="/login" element={<CustomerShell><LoginPage /></CustomerShell>} />
            <Route
              path="/account"
              element={
                <CustomerShell>
                  <ProtectedCustomerRoute>
                    <AccountPage />
                  </ProtectedCustomerRoute>
                </CustomerShell>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <CustomerShell>
                  <ProtectedCustomerRoute>
                    <OrderTrackingPage />
                  </ProtectedCustomerRoute>
                </CustomerShell>
              }
            />
            <Route path="/admin/login" element={<CustomerShell><AdminLoginPage /></CustomerShell>} />
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminDashboardPage />
                </ProtectedAdminRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
