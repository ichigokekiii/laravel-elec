import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { apiErrors } from '../../api/axios';
import AuthSessionStatus from '../../components/AuthSessionStatus';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import { useAuth } from '../../context/AuthContext';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/login.blade.php. GuestOnly moves the user on once login() saves them
export default function Login() {
    const { login } = useAuth();
    const [form, setForm] = useState({ email: '', password: '', remember: false });
    const [errors, setErrors] = useState({});
    // the reset password page sends its "password has been reset" text here
    const location = useLocation();
    const [status, setStatus] = useState(location.state?.status ?? null);
    // the guest layout has no toast, so a failure that is not a 422 shows as a red line
    const [problem, setProblem] = useState(null);
    const emailInput = useRef(null);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        try {
            await login(form);
        } catch (error) {
            // blade came back with the email kept, the password empty and the email focused
            setErrors(apiErrors(error));
            setStatus(null);
            setProblem(error.response?.status === 422 ? null : 'Could not log in. Please try again.');
            setForm({ ...form, password: '' });
            emailInput.current.focus();
        }
    }

    return (
        <GuestLayout>
            <AuthSessionStatus className="mb-4" status={status} />

            {problem && (
                <div className="mb-4 font-medium text-sm text-red-600">
                    {problem}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="email">Email</InputLabel>
                    <TextInput ref={emailInput} id="email" className="block mt-1 w-full" type="email" name="email" value={form.email} onChange={change} required autoFocus autoComplete="username" />
                    <InputError messages={errors.email} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password">Password</InputLabel>
                    <TextInput id="password" className="block mt-1 w-full" type="password" name="password" value={form.password} onChange={change} required autoComplete="current-password" />
                    <InputError messages={errors.password} className="mt-2" />
                </div>

                <div className="block mt-4">
                    <label htmlFor="remember_me" className="inline-flex items-center">
                        <input
                            id="remember_me"
                            type="checkbox"
                            className="rounded border-gray-300 text-indigo-600 shadow-sm focus:ring-indigo-500"
                            name="remember"
                            checked={form.remember}
                            onChange={(event) => setForm({ ...form, remember: event.target.checked })}
                        />
                        <span className="ms-2 text-sm text-gray-600">Remember me</span>
                    </label>
                </div>

                <div className="flex items-center justify-end mt-4">
                    <Link className="underline text-sm text-gray-600 hover:text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500" to="/forgot-password">
                        Forgot your password?
                    </Link>

                    <PrimaryButton className="ms-3">
                        Log in
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
