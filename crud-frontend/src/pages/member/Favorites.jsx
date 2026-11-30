import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBouquets } from '../../api/bouquets';
import MemberPage from '../../components/MemberPage';
import ShowcaseListItem from '../../components/ShowcaseListItem';
import { useFlash } from '../../context/FlashContext';

// copy of member/favorites.blade.php. like blade, "favorites" are the six newest bouquets
export default function Favorites() {
    const [bouquets, setBouquets] = useState(null);
    const { showFlash } = useFlash();

    useEffect(() => {
        // no sort_by means newest first
        fetchBouquets({ per_page: 6 })
            .then((body) => setBouquets(body.data))
            .catch(() => showFlash('error', 'Could not load bouquets. Please try again.'));
    }, []);

    return (
        <MemberPage
            heading="Favorites"
            intro="A short list from the live showcase. Open any bouquet for details."
        >
            {bouquets && bouquets.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-8 py-14 text-center">
                    <p className="font-playfair text-xl font-semibold text-gray-900">Nothing saved yet</p>
                    <p className="mt-3 text-sm text-gray-600">New bouquets are added in the showcase all the time.</p>
                    <Link to="/bouquets" className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
                        Go to showcase
                    </Link>
                </div>
            )}

            {bouquets && bouquets.length > 0 && (
                <ul className="space-y-6 sm:space-y-8">
                    {bouquets.map((bouquet) => (
                        <ShowcaseListItem
                            key={bouquet.id}
                            href={'/bouquets/' + bouquet.id}
                            title={bouquet.title}
                            image={bouquet.image_url}
                            meta={bouquet.category ?? 'Collection'}
                            subline={bouquet.price_label}
                        />
                    ))}
                </ul>
            )}
        </MemberPage>
    );
}
