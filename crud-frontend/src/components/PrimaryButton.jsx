// copy of components/primary-button.blade.php
export default function PrimaryButton({ type = 'submit', className = '', children, ...props }) {
    return (
        <button {...props} type={type} className={'inline-flex items-center justify-center rounded-lg bg-accent px-4 py-3 font-semibold text-white hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent/30 focus:ring-offset-2 transition' + (className ? ' ' + className : '')}>
            {children}
        </button>
    );
}
