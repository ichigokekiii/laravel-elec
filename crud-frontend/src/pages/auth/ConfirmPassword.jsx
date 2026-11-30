import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiErrors } from '../../api/axios';
import { confirmPassword } from '../../api/auth';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import GuestLayout from '../../layouts/GuestLayout';

// copy of auth/confirm-password.blade.php. breeze went on to the page you came from, or /dashboard
export default function ConfirmPassword() {
    const location = useLocation();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    // the guest layout has no toast, so a failure that is not a 422 shows as a red line
    const [problem, setProblem] = useState(null);

    async function submit(event) {
        event.preventDefault();
        try {
            await confirmPassword({ password });
            navigate(location.state?.from ?? '/dashboard', { replace: true });
        } catch (error) {
            setErrors(apiErrors(error));
            setProblem(error.response?.status === 422 ? null : 'Could not confirm your password. Please try again.');
            setPassword('');
        }
    }

    return (
        <GuestLayout>
            <div className="mb-4 text-sm text-gray-600">
                This is a secure area of the application. Please confirm your password before continuing.
            </div>

            {problem && (
                <div className="mb-4 font-medium text-sm text-red-600">
                    {problem}
                </div>
            )}

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="password">Password</InputLabel>

                    <TextInput id="password" className="block mt-1 w-full" type="password" name="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />

                    <InputError messages={errors.password} className="mt-2" />
                </div>

                <div className="flex justify-end mt-4">
                    <PrimaryButton>
                        Confirm
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
