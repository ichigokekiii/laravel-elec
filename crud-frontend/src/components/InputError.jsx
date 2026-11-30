// copy of components/input-error.blade.php. messages is an array or one string
export default function InputError({ messages, className = '' }) {
    const list = [].concat(messages ?? []);
    if (list.length === 0) {
        return null;
    }

    return (
        <ul className={'text-sm text-red-600 space-y-1' + (className ? ' ' + className : '')}>
            {list.map((message) => (
                <li key={message}>{message}</li>
            ))}
        </ul>
    );
}
