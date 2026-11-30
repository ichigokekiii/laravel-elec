import { useFlash } from '../context/FlashContext';

// copy of components/flash.blade.php. the timer lives in FlashContext
export default function Flash() {
    const { flash, hideFlash } = useFlash();

    if (!flash) {
        return null;
    }

    return (
        <div
            role="status"
            className="fixed top-20 right-4 z-50 w-[min(100%-2rem,22rem)]"
            style={flash.hiding ? { opacity: 0, transition: 'opacity 300ms' } : undefined}
        >
            <div className={flash.kind === 'error' ? 'flex items-start gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg shadow-gray-900/10 border border-red-200' : 'flex items-start gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg shadow-gray-900/10 border border-accent/40'}>
                <p className="flex-1 text-sm text-gray-800">{flash.text}</p>
                <button type="button" onClick={hideFlash} aria-label="Close" className="shrink-0 text-gray-500 hover:text-gray-900">
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
