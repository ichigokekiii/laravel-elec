import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Dropdown from '../components/Dropdown';
import DropdownLink from '../components/DropdownLink';
import { useAuth } from '../context/AuthContext';

// copy of layouts/navigation.blade.php
export default function Navigation() {
    const { user, logout } = useAuth();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    // same as request()->routeIs(...) in blade
    function linkClass(active) {
        return active ? 'text-accent' : 'hover:text-accent';
    }

    // breeze sent you home after logging out. leave first, or RequireAuth sends you to /login
    async function handleLogout() {
        navigate('/');
        await logout();
    }

    return (
        <nav className="sticky top-0 z-40 w-full border-b border-gray-200 bg-[#ffffffee] backdrop-blur-md">
            <div className="max-w-7xl mx-auto flex items-center gap-3 px-4 py-3 md:gap-6 md:px-8 md:py-4">
                <div className="flex flex-1 items-center justify-start min-w-0">
                    <Link to="/" className="text-lg font-semibold tracking-wide text-brand lowercase shrink-0">
                        petal express
                    </Link>
                </div>

                <div className="hidden md:flex flex-1 justify-center gap-6 lg:gap-8 text-sm text-gray-700">
                    <Link to="/orders" className={linkClass(pathname.startsWith('/orders'))}>My Orders</Link>
                    <Link to="/favorites" className={linkClass(pathname.startsWith('/favorites'))}>Favorites</Link>
                    <Link to="/account" className={linkClass(pathname.startsWith('/account'))}>Account</Link>
                    {user.role === 'admin' && (
                        <Link to="/admin/posts" className={linkClass(pathname.startsWith('/admin/posts'))}>Showcase</Link>
                    )}
                    {user.role === 'user' && (
                        <Link to="/posts/submit" className={linkClass(pathname.startsWith('/posts/submit'))}>Custom order</Link>
                    )}
                </div>

                <div className="flex flex-1 items-center justify-end gap-3 min-w-0">
                    <button type="button" className="md:hidden p-2 text-gray-700" onClick={() => setOpen(!open)} aria-label="Menu">
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>

                    <div className="hidden sm:block">
                        <Dropdown
                            trigger={(
                                <button className="inline-flex items-center rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 hover:text-accent focus:outline-none transition">
                                    <span>{user.name}</span>
                                    <svg className="fill-current h-4 w-4 ms-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                    </svg>
                                </button>
                            )}
                        >
                            <DropdownLink to="/profile">Profile</DropdownLink>
                            <form onSubmit={(event) => { event.preventDefault(); handleLogout(); }}>
                                <DropdownLink to="/logout" onClick={handleLogout}>
                                    Log Out
                                </DropdownLink>
                            </form>
                        </Dropdown>
                    </div>
                </div>
            </div>

            {open && (
                <div className="md:hidden border-t border-gray-100 divide-y divide-gray-100 bg-white">
                    <Link to="/orders" className="block px-4 py-3 min-h-11 text-sm text-gray-700">My Orders</Link>
                    <Link to="/favorites" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Favorites</Link>
                    <Link to="/account" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Account</Link>
                    {user.role === 'admin' && (
                        <Link to="/admin/posts" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Showcase</Link>
                    )}
                    {user.role === 'user' && (
                        <Link to="/posts/submit" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Custom order</Link>
                    )}
                    <Link to="/profile" className="block px-4 py-3 min-h-11 text-sm text-gray-700">Profile</Link>
                    <form onSubmit={(event) => { event.preventDefault(); handleLogout(); }}>
                        <button type="submit" className="block w-full text-left px-4 py-3 min-h-11 text-sm text-gray-700">Log Out</button>
                    </form>
                </div>
            )}
        </nav>
    );
}
