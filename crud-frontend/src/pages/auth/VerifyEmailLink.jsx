import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { verifyEmail } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import GuestLayout from '../../layouts/GuestLayout';
import Forbidden from '../errors/Forbidden';

// the link from the verification email. laravel checks the signature, then breeze went to /dashboard?verified=1
export default function VerifyEmailLink() {
    const { id, hash } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { refreshUser } = useAuth();
    const [failed, setFailed] = useState(null);

    useEffect(() => {
        // the signature covers the api url, so the query string goes through unchanged
        verifyEmail(id, hash, location.search)
            .then(() => refreshUser())
            .then(() => navigate('/dashboard?verified=1', { replace: true }))
            .catch((error) => setFailed(error.response?.status === 403 ? 'forbidden' : 'error'));
    }, [id, hash]);

    // a bad or expired signature was a 403 page in blade too
    if (failed === 'forbidden') {
        return <Forbidden />;
    }

    if (failed === 'error') {
        return (
            <GuestLayout>
                <div className="font-medium text-sm text-red-600">
                    Could not verify your email. Please try the link again.
                </div>
            </GuestLayout>
        );
    }

    return null;
}
