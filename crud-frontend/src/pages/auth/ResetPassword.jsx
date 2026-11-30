import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { apiErrors } from '../../api/axios';
import { resetPassword } from '../../api/auth';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/reset-password.blade.php. the token is in the path, the email in ?email=
export default function ResetPassword() {
    const { token } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: searchParams.get('email') ?? '', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState({});
    // the guest layout has no toast, so a failure that is not a 422 shows as a red line
    const [problem, setProblem] = useState(null);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        try {
            const body = await resetPassword({ ...form, token });
            // breeze went to the login page with the status message
            navigate('/login', { state: { status: body.message } });
        } catch (error) {
            setErrors(apiErrors(error));
            setProblem(error.response?.status === 422 ? null : 'Could not reset the password. Please try again.');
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
                    <InputLabel htmlFor="email">Email</InputLabel>
                    <TextInput id="email" className="block mt-1 w-full" type="email" name="email" value={form.email} onChange={change} required autoFocus autoComplete="username" />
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
                    <PrimaryButton>
                        Reset Password
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
