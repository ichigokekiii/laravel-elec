// copy of components/admin-form-panel.blade.php
export default function AdminFormPanel({ children }) {
    return (
        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            {children}
        </div>
    );
}
