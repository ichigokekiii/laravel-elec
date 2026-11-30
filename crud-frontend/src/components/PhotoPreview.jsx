import { createContext, useContext, useEffect, useState } from 'react';

const PhotoPreviewContext = createContext(null);

// copy of components/admin-photo-preview-shell.blade.php. thumbs inside it open the big photo
export default function PhotoPreview({ children }) {
    const [preview, setPreview] = useState(null);

    // escape closes it, like @keydown.escape.window
    useEffect(() => {
        function onKey(event) {
            if (event.key === 'Escape') {
                setPreview(null);
            }
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <PhotoPreviewContext.Provider value={setPreview}>
            <div>
                {children}

                {preview && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center p-4"
                        role="dialog"
                        aria-modal="true"
                        aria-label={preview.title ? 'Photo preview for ' + preview.title : 'Photo preview'}
                    >
                        <div className="absolute inset-0 bg-gray-900" style={{ opacity: 0.8 }} onClick={() => setPreview(null)}></div>

                        <div className="relative z-10 w-full max-w-4xl rounded-[2rem] border border-gray-100 bg-white p-4 shadow-xl sm:p-6">
                            <div className="flex items-start justify-between gap-4 mb-4">
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-accent">Watermark preview</p>
                                    <p className="font-playfair text-lg font-bold text-gray-900 truncate">{preview.title}</p>
                                </div>
                                <button
                                    type="button"
                                    className="shrink-0 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:text-accent"
                                    onClick={() => setPreview(null)}
                                >
                                    Close
                                </button>
                            </div>

                            <img
                                src={preview.src}
                                alt=""
                                className="w-full max-h-[75vh] rounded-[1.5rem] object-contain bg-gray-50"
                            />

                            <p className="mt-3 text-xs text-gray-500">Look at the bottom-right corner for the petal express watermark.</p>
                        </div>
                    </div>
                )}
            </div>
        </PhotoPreviewContext.Provider>
    );
}

// copy of components/admin-photo-thumb.blade.php. must sit inside <PhotoPreview>
export function PhotoThumb({ src, title = '', size = 'sm', className = '' }) {
    const openPreview = useContext(PhotoPreviewContext);

    return (
        <button
            type="button"
            aria-label={'Preview photo of ' + title}
            className={'shrink-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-zoom-in' + (className ? ' ' + className : '')}
            onClick={() => openPreview({ src, title })}
        >
            <img src={src} alt="" className={size === 'lg' ? 'h-24 w-24 rounded-xl object-cover border border-gray-100' : 'h-12 w-12 rounded-xl object-cover border border-gray-100'} />
        </button>
    );
}
