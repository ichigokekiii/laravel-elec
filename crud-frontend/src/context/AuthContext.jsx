import { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setUnauthorizedHandler } from '../api/axios';
import { fetchUser, loginUser, logoutUser, registerUser } from '../api/auth';

const AuthContext = createContext(null);

// the user is kept in localStorage too, so the nav is right on the first paint
function readStoredUser() {
    try {
        return JSON.parse(localStorage.getItem('user'));
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => (localStorage.getItem('token') ? readStoredUser() : null));
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
    const navigate = useNavigate();

    function saveSession(token, newUser) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(newUser));
        setUser(newUser);
    }

    function clearSession() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    }

    async function refreshUser() {
        const body = await fetchUser();
        localStorage.setItem('user', JSON.stringify(body.data));
        setUser(body.data);
        return body.data;
    }

    async function login(form) {
        const body = await loginUser(form);
        saveSession(body.token, body.user);
        return body.user;
    }

    async function register(form) {
        const body = await registerUser(form);
        saveSession(body.token, body.user);
        return body.user;
    }

    // breeze sent you home after logging out. leave the page first,
    // or RequireAuth sees no user and sends you to /login instead
    async function logout() {
        navigate('/');
        try {
            await logoutUser();
        } catch {
            // the api may be down or the token already gone. log out here anyway
        } finally {
            clearSession();
        }
    }

    useEffect(() => {
        // a 401 means the token is dead. RequireAuth then sends the user to /login
        setUnauthorizedHandler(clearSession);

        if (!localStorage.getItem('token')) {
            return;
        }

        // a network error keeps the stored user. only a 401 logs out
        refreshUser()
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
