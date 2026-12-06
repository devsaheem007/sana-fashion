import { Route, Routes } from 'react-router-dom';
import Layout, { FocusLayout } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import { OrderConfirmation } from './pages/Orders.jsx';
import { ForgotPassword, Login, Register, ResetPassword, VerifyEmail } from './pages/Auth.jsx';
import { AccountLayout, Addresses, OrderDetail, OrdersPage, Overview, Profile, RequireAuth, WishlistPage } from './pages/Account.jsx';
import { About, Contact, Faq, NotFound, Privacy, Returns, Terms } from './pages/Static.jsx';
import { AdminLayout, AdminLogin, AdminProvider } from './admin/AdminShell.jsx';
import Dashboard from './admin/Dashboard.jsx';
import { ProductForm, ProductList } from './admin/Products.jsx';
import { AdminOrderDetail, AdminOrders, AdminReviews, AdminSettings, Brands, Categories, Collections, Coupons, Customers, Inbox } from './admin/Manage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Admin: its own login, its own cookie, its own provider */}
      <Route path="/admin/*" element={<AdminProvider><AdminRoutes /></AdminProvider>} />

      {/* Focus pages: no store header/footer */}
      <Route element={<FocusLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="/order-confirmation/:id" element={<RequireAuth><OrderConfirmation /></RequireAuth>} />
      </Route>

      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/about" element={<About />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/returns" element={<Returns />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
          <Route index element={<Overview />} />
          <Route path="profile" element={<Profile />} />
          <Route path="addresses" element={<Addresses />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="wishlist" element={<WishlistPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<ProductList />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<Categories />} />
        <Route path="brands" element={<Brands />} />
        <Route path="collections" element={<Collections />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrderDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
    </Routes>
  );
}
