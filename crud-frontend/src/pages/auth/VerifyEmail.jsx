import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { sendVerificationEmail } from '../../api/auth';
import PrimaryButton from '../../components/PrimaryButton';
import { useAuth } from '../../context/AuthContext';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/verify-email.blade.php
export default function VerifyEmail() {
    const { user, logout } = useAuth();
    const [status, setStatus] = useState(null);

    // breeze sent a verified user straight on to /dashboard
    if (user.email_verified) {
        return <Navigate to="/dashboard" replace />;
    }

    async function resend(event) {
        event.preventDefault();
        try {
            const body = await sendVerificationEmail();
            setStatus(body.status);
        } catch {
            setStatus('failed');
        }
    }

    function logOut(event) {
        event.preventDefault();
        logout();
    }

    return (
        <GuestLayout>
            <div className="mb-4 text-sm text-gray-600">
                Thanks for signing up! Before getting started, could you verify your email address by clicking on the link we just emailed to you? If you didn't receive the email, we will gladly send you another.
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-4 font-medium text-sm text-green-600">
                    A new verification link has been sent to the email address you provided during registration.
                </div>
            )}

            {status === 'failed' && (
                <div className="mb-4 font-medium text-sm text-red-600">
                    Could not send the email. Please try again.
                </div>
            )}

            <div className="mt-4 flex items-center justify-between">
                <form onSubmit={resend}>
                    <div>
                        <PrimaryButton>
                            Resend Verification Email
                        </PrimaryButton>
                    </div>
                </form>

                <form onSubmit={logOut}>
                    <button type="submit" className="underline text-sm text-gray-600 hover:text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                        Log Out
                    </button>
                </form>
            </div>
        </GuestLayout>
    );
}
