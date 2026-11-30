import { useState } from 'react';
import { apiErrors } from '../../api/axios';
import InputError from '../../components/InputError';
import { useAuth } from '../../context/AuthContext';
import GuestLayout from '../../layouts/GuestLayout';

// stub. task 7 ports auth/login.blade.php. it already logs in, so the checks can run.
// GuestOnly moves the user on once login() saves them
export default function Login() {
    const { login } = useAuth();
    const [form, setForm] = useState({ email: '', password: '', remember: false });
    const [errors, setErrors] = useState({});

    async function submit(event) {
        event.preventDefault();
        try {
            await login(form);
        } catch (error) {
            setErrors(apiErrors(error));
        }
    }

    return (
        <GuestLayout>
            <form onSubmit={submit}>
                <input id="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                <InputError messages={errors.email} />
                <input id="password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
                <button type="submit">Log in</button>
            </form>
        </GuestLayout>
    );
}
