// copy of components/input-label.blade.php
export default function InputLabel({ className = '', children, ...props }) {
    return (
        <label {...props} className={'block font-medium text-sm text-gray-700' + (className ? ' ' + className : '')}>
            {children}
        </label>
    );
}
