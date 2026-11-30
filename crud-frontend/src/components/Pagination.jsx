import { useLocation } from 'react-router-dom';

// copy of vendor/pagination/tailwind.blade.php, drawn from laravel's meta.links
export default function Pagination({ meta, onPage }) {
    const location = useLocation();

    if (!meta || meta.last_page <= 1) {
        return null;
    }

    // keeps the other query values, so a new tab opens the same list
    function pageHref(page) {
        const params = new URLSearchParams(location.search);
        params.set('page', page);
        return location.pathname + '?' + params.toString();
    }

    function go(event, page) {
        event.preventDefault();
        // blade loaded a new page, which starts at the top
        window.scrollTo(0, 0);
        onPage(page);
    }

    const current = meta.current_page;
    // the first and last links are previous and next
    const numbers = meta.links.slice(1, -1);

    return (
        <nav role="navigation" aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
            {current <= 1 ? (
                <span className="inline-flex h-10 items-center rounded-full border border-gray-200 px-4 text-sm text-gray-400">Previous</span>
            ) : (
                <a href={pageHref(current - 1)} onClick={(event) => go(event, current - 1)} rel="prev" className="inline-flex h-10 items-center rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:text-accent">Previous</a>
            )}

            {numbers.map((link, index) => {
                if (link.url === null) {
                    return <span key={'dots' + index} className="px-1 text-sm text-gray-500">{link.label}</span>;
                }
                const page = Number(link.label);
                if (page === current) {
                    return <span key={page} className="inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-accent px-3 text-sm font-semibold text-white" aria-current="page">{page}</span>;
                }
                return <a key={page} href={pageHref(page)} onClick={(event) => go(event, page)} className="inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:text-accent">{page}</a>;
            })}

            {current < meta.last_page ? (
                <a href={pageHref(current + 1)} onClick={(event) => go(event, current + 1)} rel="next" className="inline-flex h-10 items-center rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:text-accent">Next</a>
            ) : (
                <span className="inline-flex h-10 items-center rounded-full border border-gray-200 px-4 text-sm text-gray-400">Next</span>
            )}
        </nav>
    );
}
