import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// the old breeze /dashboard url: admins go to the showcase, members to their orders
export default function Dashboard() {
    const { user } = useAuth();
    return <Navigate to={user.role === 'admin' ? '/admin/posts' : '/orders'} replace />;
}
