import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Forbidden from '../pages/errors/Forbidden';

// guests go to /login and come back here after. a wrong role sees the 403 page
export default function RequireAuth({ role, children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (!user) {
        // a token with no saved user: wait for /api/user before deciding
        if (loading) {
            return null;
        }
        const from = location.pathname + location.search + location.hash;
        return <Navigate to="/login" replace state={{ from }} />;
    }

    if (role && user.role !== role) {
        return <Forbidden />;
    }

    return children;
}
