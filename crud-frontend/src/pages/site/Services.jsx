import PageBanner from '../../components/PageBanner';
import SiteLayout from '../../layouts/SiteLayout';

const SERVICES = [
    'Same-day bouquet delivery in selected Metro Manila areas',
    'Custom arrangements for events and school orgs',
    'Add-on cards, chocolates, and simple gift wrapping',
    'Member tracking for orders and saved favorites',
];

// copy of pages/services.blade.php
export default function Services() {
    return (
        <SiteLayout title="Services">
            <section className="relative isolate overflow-hidden border-b border-gray-100 bg-page pt-20 pb-16 px-6 md:px-12">
                <img src="https://images.unsplash.com/photo-1487530811176-3780de880c2d?q=80&w=1600" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover blur-[1px] scale-[1.02]" />
                <div className="absolute inset-0 -z-10 bg-white/25"></div>

                <div className="max-w-3xl">
                    <PageBanner eyebrow="What we offer" title="Care for" script="Every Moment">
                        <p className="text-gray-800">Same-day delivery, custom arrangements, and simple member tracking once you sign in.</p>
                    </PageBanner>
                </div>
            </section>

            <section className="bg-page py-24 px-6 md:px-12">
                <div className="max-w-content mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {SERVICES.map((service) => (
                        <div key={service} className="rounded-[2rem] border border-gray-100 bg-white p-8 hover:shadow-xl transition">
                            <p className="font-playfair text-xl font-semibold text-gray-900 leading-snug">{service}</p>
                        </div>
                    ))}
                </div>
            </section>
        </SiteLayout>
    );
}
