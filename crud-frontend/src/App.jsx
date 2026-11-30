import { Route, Routes } from 'react-router-dom';
import GuestOnly from './components/GuestOnly';
import RequireAuth from './components/RequireAuth';
import ScrollToTop from './components/ScrollToTop';
import PostsCreate from './pages/admin/PostsCreate';
import PostsEdit from './pages/admin/PostsEdit';
import PostsIndex from './pages/admin/PostsIndex';
import PostsTrash from './pages/admin/PostsTrash';
import ConfirmPassword from './pages/auth/ConfirmPassword';
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import VerifyEmailLink from './pages/auth/VerifyEmailLink';
import NotFound from './pages/errors/NotFound';
import Account from './pages/member/Account';
import Dashboard from './pages/member/Dashboard';
import Favorites from './pages/member/Favorites';
import Orders from './pages/member/Orders';
import PostShow from './pages/member/PostShow';
import PostSubmit from './pages/member/PostSubmit';
import ProfileEdit from './pages/profile/ProfileEdit';
import About from './pages/site/About';
import BouquetShow from './pages/site/BouquetShow';
import BouquetsIndex from './pages/site/BouquetsIndex';
import Contact from './pages/site/Contact';
import Home from './pages/site/Home';
import Services from './pages/site/Services';

// the same urls the blade site had
export default function App() {
    return (
        <>
            <ScrollToTop />
            <Routes>
                {/* public pages */}
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/services" element={<Services />} />
                <Route path="/bouquets" element={<BouquetsIndex />} />
                <Route path="/bouquets/:id" element={<BouquetShow />} />
                <Route path="/contact" element={<Contact />} />

                {/* guests only */}
                <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
                <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
                <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
                <Route path="/reset-password/:token" element={<GuestOnly><ResetPassword /></GuestOnly>} />

                {/* any logged in user */}
                <Route path="/verify-email" element={<RequireAuth><VerifyEmail /></RequireAuth>} />
                <Route path="/verify-email/:id/:hash" element={<RequireAuth><VerifyEmailLink /></RequireAuth>} />
                <Route path="/confirm-password" element={<RequireAuth><ConfirmPassword /></RequireAuth>} />
                <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
                <Route path="/favorites" element={<RequireAuth><Favorites /></RequireAuth>} />
                <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
                <Route path="/profile" element={<RequireAuth><ProfileEdit /></RequireAuth>} />

                {/* members only */}
                <Route path="/posts/submit" element={<RequireAuth role="user"><PostSubmit /></RequireAuth>} />
                <Route path="/posts/:id" element={<RequireAuth role="user"><PostShow /></RequireAuth>} />

                {/* admins only */}
                <Route path="/admin/posts" element={<RequireAuth role="admin"><PostsIndex /></RequireAuth>} />
                <Route path="/admin/posts/create" element={<RequireAuth role="admin"><PostsCreate /></RequireAuth>} />
                <Route path="/admin/posts/trash" element={<RequireAuth role="admin"><PostsTrash /></RequireAuth>} />
                <Route path="/admin/posts/:id/edit" element={<RequireAuth role="admin"><PostsEdit /></RequireAuth>} />

                <Route path="*" element={<NotFound />} />
            </Routes>
        </>
    );
}
