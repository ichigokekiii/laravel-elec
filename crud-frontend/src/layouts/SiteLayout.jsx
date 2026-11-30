import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Flash from '../components/Flash';
import { useAuth } from '../context/AuthContext';

// copy of components/site-layout.blade.php. the body classes sit on the outer div
export default function SiteLayout({ title, children }) {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        document.title = title ? `${title} | Petal Express` : 'Petal Express';
    }, [title]);

    // same as request()->routeIs(...) in blade
    function linkClass(active) {
        return active ? 'text-accent' : 'hover:text-accent';
    }

    return (
        <div className="font-sans bg-page text-gray-900 min-h-screen flex flex-col">
            <Flash />
            <nav className="sticky top-0 z-40 w-full border-b border-gray-200 bg-[#ffffffee] backdrop-blur-md">
                <div className="max-w-7xl mx-auto grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 md:gap-6 md:px-8 md:py-4">
                    <Link to="/" className="text-lg font-semibold tracking-wide text-brand lowercase">
                        petal express
                    </Link>

                    <div className="hidden md:flex justify-center gap-8 text-sm text-gray-700">
                        <Link to="/" className={linkClass(pathname === '/')}>Home</Link>
                        <Link to="/about" className={linkClass(pathname === '/about')}>About</Link>
                        <Link to="/bouquets" className={linkClass(pathname.startsWith('/bouquets'))}>Showcase</Link>
                        <Link to="/services" className={linkClass(pathname === '/services')}>Services</Link>
                        <Link to="/contact" className={linkClass(pathname === '/contact')}>Contact</Link>
                    </div>

                    <div className="flex items-center justify-end gap-3">
                        <button type="button" className="md:hidden p-2 text-gray-700" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
                            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                        </button>

                        {user ? (
                            <Link to="/orders" className="hidden sm:inline-flex min-h-11 items-center rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-accent">
                                My account
                            </Link>
                        ) : (
                            <Link to="/login" className="rounded-full border border-gray-200 px-4 py-2 md:px-6 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-accent">
                                Login
                            </Link>
                        )}
                    </div>
                </div>

                {mobileOpen && (
                    <div className="md:hidden border-t border-gray-100 divide-y divide-gray-100 bg-white">
                        <Link to="/" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Home</Link>
                        <Link to="/about" className="block px-4 py-3 min-h-11 text-sm text-gray-700">About</Link>
                        <Link to="/bouquets" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Showcase</Link>
                        <Link to="/services" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Services</Link>
                        <Link to="/contact" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Contact</Link>
                    </div>
                )}
            </nav>

            <main className="flex-1">
                {children}
            </main>

            <footer className="mt-12 bg-white px-4 py-10 md:px-8">
                <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 md:grid-cols-4">
                    <div className="space-y-5">
                        <h2 className="text-2xl font-semibold tracking-wide text-brand lowercase">petal express</h2>
                        <div className="flex gap-5 text-gray-500">
                            <span aria-hidden="true">Fb</span>
                            <span aria-hidden="true">Ig</span>
                            <span aria-hidden="true">X</span>
                        </div>
                        <a href="mailto:petalexpressotp@gmail.com" className="block text-sm text-gray-600 hover:text-accent">
                            petalexpressotp@gmail.com
                        </a>
                    </div>

                    <div>
                        <h3 className="mb-4 text-sm font-semibold text-gray-800">Company</h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><Link to="/about" className="hover:text-accent">About Us</Link></li>
                            <li><Link to="/bouquets" className="hover:text-accent">Showcase</Link></li>
                            <li><Link to="/services" className="hover:text-accent">Services</Link></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="mb-4 text-sm font-semibold text-gray-800">Support</h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><Link to="/contact" className="hover:text-accent">Contact Us</Link></li>
                            <li><Link to="/about" className="hover:text-accent">FAQs</Link></li>
                            <li><Link to={user ? '/account' : '/login'} className="hover:text-accent">My Account</Link></li>
                        </ul>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-gray-800">Share us your thoughts!</h3>
                        <Link to="/contact" className="inline-flex rounded-full bg-gray-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-white hover:bg-accent-hover">
                            Give Feedback
                        </Link>
                    </div>
                </div>

                <p className="mt-10 text-center text-sm text-gray-500">
                    &copy; 2026 Petal Express. All rights reserved.
                </p>
            </footer>
        </div>
    );
}
