import { Link } from 'react-router-dom';
import MemberPage from '../../components/MemberPage';
import { useAuth } from '../../context/AuthContext';

// copy of member/orders.blade.php
export default function Orders() {
    const { user } = useAuth();

    return (
        <MemberPage
            heading="My orders"
            intro="Delivery tracking will appear here once checkout is connected. For now, browse the showcase or send a custom request."
        >
            <div className="rounded-2xl border border-gray-200 bg-white px-8 py-14 sm:px-10 sm:py-16 text-left">
                <p className="font-playfair text-2xl font-semibold text-gray-900">No deliveries yet</p>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-600">
                    When you order through Petal Express, your receipt and status will list here.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-4">
                    <Link
                        to="/bouquets"
                        className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center rounded-full bg-gray-900 px-8 text-xs font-semibold uppercase tracking-wide text-white border-2 border-gray-900 transition active:scale-[0.98] hover:bg-transparent hover:text-gray-900"
                    >
                        View showcase
                    </Link>
                    {/* the custom order form is for members only */}
                    {user.role === 'user' && (
                        <Link
                            to="/posts/submit"
                            className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center rounded-full border border-gray-300 bg-white px-8 text-xs font-semibold uppercase tracking-wide text-gray-700 transition active:scale-[0.98] hover:border-accent hover:text-accent"
                        >
                            Custom order
                        </Link>
                    )}
                </div>
            </div>
        </MemberPage>
    );
}
