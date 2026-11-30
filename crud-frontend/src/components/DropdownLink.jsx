import { Link } from 'react-router-dom';

const CLASSES = 'block w-full px-4 py-2 text-start text-sm leading-5 text-gray-700 hover:bg-gray-100 focus:outline-none focus:bg-gray-100 transition duration-150 ease-in-out';

// copy of components/dropdown-link.blade.php. pass onClick for an action instead of a page
export default function DropdownLink({ to, onClick, children }) {
    if (onClick) {
        return <a href={to} className={CLASSES} onClick={(event) => { event.preventDefault(); onClick(); }}>{children}</a>;
    }
    return <Link to={to} className={CLASSES}>{children}</Link>;
}
