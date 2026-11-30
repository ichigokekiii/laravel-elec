import { Link, useSearchParams } from 'react-router-dom';
import PageBanner from '../../components/PageBanner';
import Pagination from '../../components/Pagination';
import QueryBar from '../../components/QueryBar';
import ShowcaseListItem from '../../components/ShowcaseListItem';
import useBouquetList from '../../hooks/useBouquetList';
import SiteLayout from '../../layouts/SiteLayout';

const PILL = 'inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm ';
const PILL_ON = 'bg-accent text-white';
const PILL_OFF = 'border border-gray-200 bg-white text-gray-700 hover:text-accent';

// copy of pages/bouquets-index.blade.php plus the query bar
export default function BouquetsIndex() {
    const list = useBouquetList(9);
    const [searchParams] = useSearchParams();
    const activeCategory = Number(list.query.category) || null;
    const allCount = list.categories.reduce((sum, category) => sum + category.posts_count, 0);

    // a pill sets the same category value as the query bar and keeps the rest of the query
    function categoryHref(id) {
        const params = new URLSearchParams(searchParams);
        params.delete('page');
        if (id) {
            params.set('category', id);
        } else {
            params.delete('category');
        }
        const text = params.toString();
        return '/bouquets' + (text ? '?' + text : '');
    }

    return (
        <SiteLayout title="Showcase">
            <section className="relative isolate overflow-hidden border-b border-gray-100 bg-page pt-20 pb-20 px-6 md:px-12">
                <img src="/images/bouquets/01.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover blur-[1px] scale-[1.02]" />
                <div className="absolute inset-0 -z-10 bg-white/25"></div>

                <div className="max-w-4xl mx-auto">
                    <PageBanner eyebrow="The Collection" title="Blooms for" script="Every Moment">
                        <p className="text-gray-800">Browse our current sets. Tap a bouquet for details and delivery options.</p>
                    </PageBanner>
                </div>
            </section>

            <section className="bg-page py-20 px-6 md:px-12">
                <div className="max-w-4xl mx-auto space-y-10">
                    <div className="flex flex-wrap gap-3">
                        <Link to={categoryHref(null)} className={PILL + (activeCategory ? PILL_OFF : PILL_ON)}>
                            All
                            <span className={activeCategory ? 'text-gray-500' : 'text-white/80'}>{allCount}</span>
                        </Link>
                        {list.categories.map((category) => (
                            <Link key={category.id} to={categoryHref(category.id)} className={PILL + (activeCategory === category.id ? PILL_ON : PILL_OFF)}>
                                {category.name}
                                <span className={activeCategory === category.id ? 'text-white/80' : 'text-gray-500'}>{category.posts_count}</span>
                            </Link>
                        ))}
                    </div>

                    {/* new for the lab. space-y-10 spaces every child the same, so the page is blade's without it */}
                    <QueryBar query={list.query} categories={list.categories} errors={list.errors} onChange={list.setQuery} onReset={list.resetQuery} />

                    <p className="text-center text-sm text-gray-600 sm:text-left">
                        Newest bouquets first. Open any row for photos, pricing, and delivery options.
                    </p>

                    <ul className="space-y-6 sm:space-y-8">
                        {list.bouquets.map((bouquet) => (
                            <ShowcaseListItem
                                key={bouquet.id}
                                href={`/bouquets/${bouquet.id}`}
                                title={bouquet.title}
                                image={bouquet.image_url}
                                meta={bouquet.category ?? 'Collection'}
                                subline={bouquet.price_label}
                            />
                        ))}
                        {!list.loading && list.bouquets.length === 0 && (
                            <li className="rounded-2xl border border-dashed border-gray-200 bg-white px-8 py-14 text-center text-gray-600">
                                New blooms are on the way. Check back soon.
                            </li>
                        )}
                    </ul>

                    <div className="pt-4">
                        <Pagination meta={list.meta} onPage={(page) => list.setQuery({ page })} />
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
