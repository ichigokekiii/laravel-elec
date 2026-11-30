import { useEffect } from 'react';
import { Link } from 'react-router-dom';

// copy of layouts/guest.blade.php. blade had no toast here, so neither does this
export default function GuestLayout({ children }) {
    useEffect(() => {
        document.title = 'Petal Express';
    }, []);

    return (
        <div className="font-sans text-gray-900 antialiased bg-page">
            <div className="min-h-screen flex flex-col sm:justify-center items-center pt-6 sm:pt-0">
                <div className="flex flex-col items-center gap-2 mb-2">
                    <Link to="/" className="text-2xl font-semibold tracking-wide text-brand lowercase">
                        petal express
                    </Link>
                </div>

                <div className="w-full sm:max-w-md mt-4 px-6 py-6 bg-white shadow-2xl overflow-hidden sm:rounded-3xl border border-gray-100">
                    {children}
                </div>
            </div>
        </div>
    );
}
