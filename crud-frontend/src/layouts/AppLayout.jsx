import { useEffect } from 'react';
import BackToHome from '../components/BackToHome';
import Flash from '../components/Flash';
import Navigation from './Navigation';

// copy of layouts/app.blade.php. shell is the header width, as in AppLayout.php
export default function AppLayout({ shell = 'max-w-7xl', header, children }) {
    useEffect(() => {
        document.title = 'Petal Express';
    }, []);

    return (
        <div className="font-sans antialiased bg-page">
            <div className="min-h-screen bg-page">
                <Flash />
                <Navigation />

                {header && (
                    <header className="bg-white border-b border-gray-100">
                        <div className={shell + ' mx-auto w-full py-5 px-4 sm:px-6 lg:px-8 space-y-3'}>
                            <BackToHome />
                            {header}
                        </div>
                    </header>
                )}

                <main className="w-full">
                    {children}
                </main>
            </div>
        </div>
    );
}
