import { Link } from 'react-router-dom';

// copy of components/showcase-list-item.blade.php (no page used the note or actions slots)
export default function ShowcaseListItem({ href, title, image, alt = '', meta, subline }) {
    return (
        <li>
            <Link
                to={href}
                className="group flex w-full items-center gap-6 rounded-2xl border border-gray-200 bg-white p-6 transition hover:border-accent/25 active:scale-[0.99] sm:gap-10 sm:p-8"
            >
                <img
                    src={image}
                    alt={alt !== '' ? alt : title}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover border border-gray-100 sm:h-24 sm:w-24"
                />

                <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5 sm:gap-2">
                    {meta != null && (
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                            {meta}
                        </p>
                    )}

                    <h3 className="font-playfair text-lg font-semibold leading-snug text-gray-900 group-hover:text-accent transition-colors sm:text-xl truncate">
                        {title}
                    </h3>

                    {subline != null && (
                        <p className="text-sm font-semibold text-accent sm:text-base">
                            {subline}
                        </p>
                    )}
                </div>

                <span className="ml-auto flex shrink-0 items-center self-center min-h-11 pl-6 text-xs font-semibold uppercase tracking-wide text-gray-400 group-hover:text-accent sm:pl-8">
                    View
                </span>
            </Link>
        </li>
    );
}
