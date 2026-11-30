import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// login, register and password pages. a logged in user goes back where they came from, or /dashboard
export default function GuestOnly({ children }) {
    const { user } = useAuth();
    const location = useLocation();

    if (user) {
        return <Navigate to={location.state?.from ?? '/dashboard'} replace />;
    }

    return children;
}
