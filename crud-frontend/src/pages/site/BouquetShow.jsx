import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchBouquet } from '../../api/bouquets';
import { useFlash } from '../../context/FlashContext';
import SiteLayout from '../../layouts/SiteLayout';
import NotFound from '../errors/NotFound';

// copy of pages/bouquets-show.blade.php
export default function BouquetShow() {
    const { id } = useParams();
    const [bouquet, setBouquet] = useState(null);
    const [missing, setMissing] = useState(false);
    const { showFlash } = useFlash();

    useEffect(() => {
        setBouquet(null);
        setMissing(false);
        fetchBouquet(id)
            .then((body) => setBouquet(body.data))
            .catch((error) => {
                // laravel said 404, so show laravel's 404 page like blade did
                if (error.response?.status === 404) {
                    setMissing(true);
                } else {
                    showFlash('error', 'Could not load this bouquet. Please try again.');
                }
            });
    }, [id]);

    if (missing) {
        return <NotFound />;
    }

    if (!bouquet) {
        return <SiteLayout title="Showcase" />;
    }

    return (
        <SiteLayout title={bouquet.title}>
            <section className="bg-page pt-24 md:pt-28 pb-24 px-6 md:px-12">
                <div className="max-w-4xl mx-auto grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
                    <div className="overflow-hidden rounded-[2.5rem] border border-gray-100">
                        <img src={bouquet.image_url} alt={bouquet.title} className="h-full w-full object-cover min-h-[420px]" />
                    </div>

                    <div>
                        <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-3">Petal Express</p>
                        <h1 className="font-playfair text-5xl md:text-6xl font-bold text-gray-900 leading-tight">{bouquet.title}</h1>
                        <p className="mt-4 text-2xl font-semibold text-accent">{bouquet.price_label}</p>
                        <p className="mt-3 text-sm text-gray-600">
                            {bouquet.category ?? 'Uncategorized'}
                            {bouquet.added_by && ' · Added by ' + bouquet.added_by}
                        </p>
                        <p className="mt-6 text-base md:text-lg font-light leading-relaxed text-gray-600">{bouquet.body}</p>

                        <div className="mt-10 flex flex-wrap gap-4">
                            <Link to="/bouquets" className="inline-flex min-h-11 items-center rounded-full bg-gray-900 text-white px-8 text-xs font-semibold uppercase tracking-wide border-2 border-gray-900 hover:bg-transparent hover:text-gray-900 transition">
                                Back to showcase
                            </Link>
                            <Link to="/contact" className="inline-flex min-h-11 items-center rounded-full border border-gray-200 bg-white px-8 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:text-accent transition">
                                Ask about this set
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
