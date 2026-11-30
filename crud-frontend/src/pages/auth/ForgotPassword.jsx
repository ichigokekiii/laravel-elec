import { useState } from 'react';
import { apiErrors } from '../../api/axios';
import { sendResetLink } from '../../api/auth';
import AuthSessionStatus from '../../components/AuthSessionStatus';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/forgot-password.blade.php
export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState({});
    const [status, setStatus] = useState(null);
    // the guest layout has no toast, so a failure that is not a 422 shows as a red line
    const [problem, setProblem] = useState(null);

    async function submit(event) {
        event.preventDefault();
        try {
            const body = await sendResetLink({ email });
            // laravel's own "We have emailed your password reset link." text
            // breeze did not keep the typed email after a success
            setEmail('');
            setErrors({});
            setProblem(null);
            setStatus(body.message);
        } catch (error) {
            setErrors(apiErrors(error));
            setStatus(null);
            setProblem(error.response?.status === 422 ? null : 'Could not send the link. Please try again.');
        }
    }

    return (
        <GuestLayout>
            <div className="mb-4 text-sm text-gray-600">
                Forgot your password? No problem. Just let us know your email address and we will email you a password reset link that will allow you to choose a new one.
            </div>

            <AuthSessionStatus className="mb-4" status={status} />

            {problem && (
                <div className="mb-4 font-medium text-sm text-red-600">
                    {problem}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="email">Email</InputLabel>
                    <TextInput id="email" className="block mt-1 w-full" type="email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus />
                    <InputError messages={errors.email} className="mt-2" />
                </div>

                <div className="flex items-center justify-end mt-4">
                    <PrimaryButton>
                        Email Password Reset Link
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
