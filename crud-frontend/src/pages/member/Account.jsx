import { Link } from 'react-router-dom';
import MemberPage from '../../components/MemberPage';
import { useAuth } from '../../context/AuthContext';

// copy of member/account.blade.php
export default function Account() {
    const { user, logout } = useAuth();

    function logOut(event) {
        event.preventDefault();
        logout();
    }

    return (
        <MemberPage
            heading="Account"
            intro="Profile and sign-in for your Petal Express member area."
        >
            <dl className="rounded-2xl border border-gray-200 bg-white divide-y divide-gray-200">
                <div className="p-8 sm:p-10 sm:flex sm:items-center sm:gap-8">
                    <dt className="sr-only">Avatar</dt>
                    <dd className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-lg font-bold text-accent">
                        {user.name.slice(0, 1).toUpperCase()}
                    </dd>
                    <div className="mt-6 sm:mt-0 min-w-0 flex-1 grid gap-6 sm:grid-cols-2">
                        <div>
                            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Name</dt>
                            <dd className="mt-1 font-playfair text-xl font-semibold text-gray-900">{user.name}</dd>
                        </div>
                        <div>
                            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</dt>
                            <dd className="mt-1 text-sm text-gray-800 break-all">{user.email}</dd>
                        </div>
                        <div className="sm:col-span-2">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Role</dt>
                            <dd className="mt-1 text-sm text-gray-700">{user.role === 'admin' ? 'Shop admin' : 'Member'}</dd>
                        </div>
                    </div>
                </div>

                <div className="p-8 sm:p-10 flex flex-wrap gap-4">
                    <Link
                        to="/profile"
                        className="inline-flex min-h-11 items-center rounded-full bg-gray-900 px-8 text-xs font-semibold uppercase tracking-wide text-white border-2 border-gray-900 transition active:scale-[0.98] hover:bg-transparent hover:text-gray-900"
                    >
                        Edit profile
                    </Link>
                    <form onSubmit={logOut}>
                        <button
                            type="submit"
                            className="inline-flex min-h-11 items-center rounded-full border border-gray-300 bg-white px-8 text-xs font-semibold uppercase tracking-wide text-gray-700 transition active:scale-[0.98] hover:border-accent hover:text-accent"
                        >
                            Log out
                        </button>
                    </form>
                </div>
            </dl>

            {user.role === 'admin' && (
                <p className="mt-8 text-sm text-gray-600">
                    <Link to="/admin/posts" className="font-semibold text-accent hover:underline">Manage showcase bouquets</Link>
                </p>
            )}
        </MemberPage>
    );
}
