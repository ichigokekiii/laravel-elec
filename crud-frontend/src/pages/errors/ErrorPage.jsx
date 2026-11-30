import { useEffect } from 'react';
import './minimal.css';

// copy of laravel's errors::minimal layout (vendor/.../Exceptions/views/minimal.blade.php)
export default function ErrorPage({ title, code, message }) {
    useEffect(() => {
        document.title = title;
    }, [title]);

    return (
        <div className="minimal-error antialiased">
            <div className="minimal-error relative flex items-top justify-center min-h-screen bg-gray-100 dark:bg-gray-900 sm:items-center sm:pt-0">
                <div className="max-w-xl mx-auto sm:px-6 lg:px-8">
                    <div className="flex items-center pt-8 sm:justify-start sm:pt-0">
                        <div className="px-4 text-lg text-gray-500 border-r border-gray-400 tracking-wider">
                            {code}
                        </div>

                        <div className="ml-4 text-lg text-gray-500 uppercase tracking-wider">
                            {message}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
