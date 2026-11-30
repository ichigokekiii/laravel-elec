import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBouquets } from '../../api/bouquets';
import PageBanner from '../../components/PageBanner';
import ShowcaseListItem from '../../components/ShowcaseListItem';
import SiteLayout from '../../layouts/SiteLayout';

const HEROES = [
    { title: 'Carnations', img: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?q=80&w=1200' },
    { title: 'Sunflowers', img: 'https://images.unsplash.com/photo-1455659817273-f96807779a8a?q=80&w=1200' },
    { title: 'Roses', img: 'https://images.unsplash.com/photo-1519378058457-4c29a0a2efac?q=80&w=1200' },
];

// copy of pages/home.blade.php
export default function Home() {
    const [bouquets, setBouquets] = useState([]);
    const [total, setTotal] = useState(null);

    // six newest rows. meta.total counts every bouquet still in the showcase
    useEffect(() => {
        fetchBouquets({ per_page: 6 })
            .then((body) => {
                setBouquets(body.data);
                setTotal(body.meta.total);
            })
            .catch(() => {});
    }, []);

    return (
        <SiteLayout title="Home">
            <section className="bg-page pt-24 md:pt-28 pb-24 px-4 sm:px-8">
                <div className="max-w-content mx-auto">
                    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12 lg:items-end">
                        <PageBanner eyebrow="Floral Discovery" title="Discover the perfect" script="Flowers">
                            <p>Just for you! Fresh arrangements inspired by Petal Express</p>
                        </PageBanner>

                        <div className="mt-8 lg:mt-0 lg:pb-6">
                            <p className="text-base md:text-lg font-light leading-relaxed text-gray-800 mb-2">
                                Fresh flowers, delivered with care.
                            </p>
                            <p className="text-sm text-gray-500 mb-6">
                                {/* one text node, like blade, so the line draws the same */}
                                {`${total ?? ''} bouquets in the showcase. Six of the newest are below.`}
                            </p>
                            <Link to="/bouquets" className="inline-flex items-center rounded-full bg-gray-900 text-white h-14 px-8 text-sm font-semibold tracking-wide uppercase hover:bg-transparent hover:text-gray-900 border-2 border-gray-900 transition">
                                Shop Now
                            </Link>
                        </div>
                    </div>

                    <div className="mt-16 grid gap-4 md:grid-cols-3 h-auto md:h-[500px]">
                        {HEROES.map((hero, i) => (
                            <div key={hero.title} className={'relative overflow-hidden rounded-[2rem] ' + (i === 0 ? 'md:col-span-1' : '') + ' min-h-[280px]'}>
                                <img src={hero.img} alt={hero.title} className="absolute inset-0 h-full w-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                                <div className="absolute bottom-6 left-6 right-6 text-white">
                                    <p className="font-playfair text-2xl font-bold">{hero.title}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-white border-y border-gray-100 py-24 px-4 sm:px-8">
                <div className="max-w-content mx-auto">
                    <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-3">Featured</p>
                    <h2 className="font-playfair text-4xl md:text-5xl font-bold text-gray-900 mb-12">Blooms worth opening</h2>

                    <ul className="max-w-4xl space-y-6 sm:space-y-8">
                        {bouquets.map((item) => (
                            <ShowcaseListItem
                                key={item.id}
                                href={`/bouquets/${item.id}`}
                                title={item.title}
                                image={item.image_url}
                                meta={item.category ?? 'Collection'}
                                subline={item.price_label}
                            />
                        ))}
                    </ul>
                </div>
            </section>
        </SiteLayout>
    );
}
