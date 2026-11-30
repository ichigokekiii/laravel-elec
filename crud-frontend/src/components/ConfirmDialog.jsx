import { useEffect } from 'react';

// the trash page's delete dialog, made reusable. text can hold markup
export default function ConfirmDialog({ open, title, text, confirmLabel, onConfirm, onClose }) {
    // escape closes it, like @keydown.escape.window
    useEffect(() => {
        if (!open) {
            return;
        }
        function onKey(event) {
            if (event.key === 'Escape') {
                onClose();
            }
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    function submit(event) {
        event.preventDefault();
        onConfirm();
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
        >
            <div className="absolute inset-0 bg-gray-900" style={{ opacity: 0.8 }} onClick={onClose}></div>

            <form onSubmit={submit} className="relative z-10 w-full max-w-md rounded-[2rem] border border-gray-100 bg-white p-6 shadow-xl sm:p-8">
                <h3 id="confirm-dialog-title" className="font-playfair text-2xl font-bold text-gray-900">{title}</h3>
                <p className="mt-3 text-sm text-gray-600">
                    {text}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        className="inline-flex min-h-11 items-center rounded-full border border-gray-200 bg-white px-5 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:text-accent"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="inline-flex min-h-11 items-center rounded-full bg-red-700 px-5 text-xs font-semibold uppercase tracking-wide text-white hover:bg-red-800"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </form>
        </div>
    );
}
