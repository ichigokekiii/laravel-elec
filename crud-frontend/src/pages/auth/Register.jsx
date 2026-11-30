import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiErrors } from '../../api/axios';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import { useAuth } from '../../context/AuthContext';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/register.blade.php. after register() GuestOnly sends the new member on
export default function Register() {
    const { register } = useAuth();
    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState({});
    // the guest layout has no toast, so a failure that is not a 422 shows as a red line
    const [problem, setProblem] = useState(null);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        try {
            await register(form);
        } catch (error) {
            // blade kept name and email but never the passwords
            setErrors(apiErrors(error));
            setProblem(error.response?.status === 422 ? null : 'Could not register. Please try again.');
            setForm({ ...form, password: '', password_confirmation: '' });
        }
    }

    return (
        <GuestLayout>
            {problem && (
                <div className="mb-4 font-medium text-sm text-red-600">
                    {problem}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="name">Name</InputLabel>
                    <TextInput id="name" className="block mt-1 w-full" type="text" name="name" value={form.name} onChange={change} required autoFocus autoComplete="name" />
                    <InputError messages={errors.name} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="email">Email</InputLabel>
                    <TextInput id="email" className="block mt-1 w-full" type="email" name="email" value={form.email} onChange={change} required autoComplete="username" />
                    <InputError messages={errors.email} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password">Password</InputLabel>
                    <TextInput id="password" className="block mt-1 w-full" type="password" name="password" value={form.password} onChange={change} required autoComplete="new-password" />
                    <InputError messages={errors.password} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password_confirmation">Confirm Password</InputLabel>
                    <TextInput id="password_confirmation" className="block mt-1 w-full" type="password" name="password_confirmation" value={form.password_confirmation} onChange={change} required autoComplete="new-password" />
                    <InputError messages={errors.password_confirmation} className="mt-2" />
                </div>

                <div className="flex items-center justify-end mt-4">
                    <Link className="underline text-sm text-gray-600 hover:text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500" to="/login">
                        Already registered?
                    </Link>

                    <PrimaryButton className="ms-4">
                        Register
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
