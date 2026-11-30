import { useEffect, useRef, useState } from 'react';
import { apiErrors } from '../../api/axios';
import { sendVerificationEmail, updatePassword, updateProfile } from '../../api/auth';
import AdminFormPanel from '../../components/AdminFormPanel';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import { useAuth } from '../../context/AuthContext';
import { FIX_FIELDS, useFlash } from '../../context/FlashContext';
import AppLayout from '../../layouts/AppLayout';

const NO_PASSWORDS = { current_password: '', password: '', password_confirmation: '' };

// the "Saved." text from the blade partials: on screen for 2 seconds, then hidden
function SavedNote({ show, onDone }) {
    useEffect(() => {
        if (!show) {
            return;
        }
        const timer = setTimeout(onDone, 2000);
        return () => clearTimeout(timer);
    }, [show]);

    if (!show) {
        return null;
    }

    return <p className="text-sm text-gray-600">Saved.</p>;
}

// copy of profile/edit.blade.php and its three partials
export default function ProfileEdit() {
    const { user, refreshUser, logout } = useAuth();
    const { showFlash } = useFlash();
    const nameInput = useRef(null);

    const [profile, setProfile] = useState({ name: user.name, email: user.email });
    const [profileErrors, setProfileErrors] = useState({});
    const [passwords, setPasswords] = useState(NO_PASSWORDS);
    const [passwordErrors, setPasswordErrors] = useState({});
    // the session status flag blade checked: profile-updated, password-updated or verification-link-sent.
    // at is new on every save, so a second save restarts the 2 second timer
    const [status, setStatus] = useState({ flag: null, at: 0 });

    function showStatus(flag) {
        setStatus({ flag, at: Date.now() });
    }

    async function saveProfile(event) {
        event.preventDefault();
        try {
            const body = await updateProfile(profile);
            await refreshUser();
            setProfile({ name: body.data.name, email: body.data.email });
            setProfileErrors({});
            setPasswordErrors({});
            showStatus(body.status);
            // blade reloaded the page, so the name field had autofocus again
            nameInput.current.focus();
        } catch (error) {
            if (error.response?.status === 422) {
                setProfileErrors(apiErrors(error));
                setPasswordErrors({});
                showStatus(null);
                nameInput.current.focus();
                // the profile errors were in blade's default error bag, which showed the toast
                showFlash('error', FIX_FIELDS);
            } else {
                showFlash('error', 'Could not save your profile. Please try again.');
            }
        }
    }

    async function savePassword(event) {
        event.preventDefault();
        try {
            const body = await updatePassword(passwords);
            setPasswordErrors({});
            setProfileErrors({});
            showStatus(body.status);
            nameInput.current.focus();
        } catch (error) {
            if (error.response?.status === 422) {
                // blade kept these in the updatePassword bag, so no toast here
                setPasswordErrors(apiErrors(error));
                setProfileErrors({});
                showStatus(null);
                nameInput.current.focus();
            } else {
                showFlash('error', 'Could not update your password. Please try again.');
            }
        }
        // blade never refilled password fields
        setPasswords(NO_PASSWORDS);
    }

    async function resendVerification(event) {
        event.preventDefault();
        try {
            const body = await sendVerificationEmail();
            showStatus(body.status);
        } catch {
            showFlash('error', 'Could not send the email. Please try again.');
        }
    }

    function logOut(event) {
        event.preventDefault();
        logout();
    }

    function changeProfile(event) {
        setProfile({ ...profile, [event.target.name]: event.target.value });
    }

    function changePassword(event) {
        setPasswords({ ...passwords, [event.target.name]: event.target.value });
    }

    return (
        <AppLayout
            shell="max-w-4xl"
            header={(
                <>
                    <h2 className="font-playfair text-2xl font-bold text-gray-900 tracking-tight sm:text-3xl">
                        Profile
                    </h2>
                    <p className="mt-3 text-center text-sm text-gray-600 sm:text-left">
                        Update your name, email, and password for your Petal Express account.
                    </p>
                </>
            )}
        >
            <div className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                <div className="max-w-4xl mx-auto w-full space-y-8">
                    <AdminFormPanel>
                        <section>
                            <header>
                                <h2 className="text-lg font-medium text-gray-900">
                                    Profile Information
                                </h2>

                                <p className="mt-1 text-sm text-gray-600">
                                    Update your account's profile information and email address.
                                </p>
                            </header>

                            <form id="send-verification" onSubmit={resendVerification}></form>

                            <form onSubmit={saveProfile} className="mt-6 space-y-6">
                                {/* blade's hidden @csrf and @method inputs came first, so space-y-6 gave this field a top margin too */}
                                <div className="mt-6">
                                    <InputLabel htmlFor="name">Name</InputLabel>
                                    <TextInput ref={nameInput} id="name" name="name" type="text" className="mt-1 block w-full" value={profile.name} onChange={changeProfile} required autoFocus autoComplete="name" />
                                    <InputError className="mt-2" messages={profileErrors.name} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="email">Email</InputLabel>
                                    <TextInput id="email" name="email" type="email" className="mt-1 block w-full" value={profile.email} onChange={changeProfile} required autoComplete="username" />
                                    <InputError className="mt-2" messages={profileErrors.email} />

                                    {!user.email_verified && (
                                        <div>
                                            <p className="text-sm mt-2 text-gray-800">
                                                Your email address is unverified.{' '}

                                                <button form="send-verification" className="underline text-sm text-gray-600 hover:text-gray-900 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                                                    Click here to re-send the verification email.
                                                </button>
                                            </p>

                                            {status.flag === 'verification-link-sent' && (
                                                <p className="mt-2 font-medium text-sm text-green-600">
                                                    A new verification link has been sent to your email address.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center gap-4">
                                    <PrimaryButton>Save</PrimaryButton>

                                    <SavedNote key={status.at} show={status.flag === 'profile-updated'} onDone={() => showStatus(null)} />
                                </div>
                            </form>
                        </section>
                    </AdminFormPanel>

                    <AdminFormPanel>
                        <section>
                            <header>
                                <h2 className="text-lg font-medium text-gray-900">
                                    Update Password
                                </h2>

                                <p className="mt-1 text-sm text-gray-600">
                                    Ensure your account is using a long, random password to stay secure.
                                </p>
                            </header>

                            <form onSubmit={savePassword} className="mt-6 space-y-6">
                                <div className="mt-6">
                                    <InputLabel htmlFor="update_password_current_password">Current Password</InputLabel>
                                    <TextInput id="update_password_current_password" name="current_password" type="password" className="mt-1 block w-full" value={passwords.current_password} onChange={changePassword} autoComplete="current-password" />
                                    <InputError messages={passwordErrors.current_password} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="update_password_password">New Password</InputLabel>
                                    <TextInput id="update_password_password" name="password" type="password" className="mt-1 block w-full" value={passwords.password} onChange={changePassword} autoComplete="new-password" />
                                    <InputError messages={passwordErrors.password} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="update_password_password_confirmation">Confirm Password</InputLabel>
                                    <TextInput id="update_password_password_confirmation" name="password_confirmation" type="password" className="mt-1 block w-full" value={passwords.password_confirmation} onChange={changePassword} autoComplete="new-password" />
                                    <InputError messages={passwordErrors.password_confirmation} className="mt-2" />
                                </div>

                                <div className="flex items-center gap-4">
                                    <PrimaryButton>Save</PrimaryButton>

                                    <SavedNote key={status.at} show={status.flag === 'password-updated'} onDone={() => showStatus(null)} />
                                </div>
                            </form>
                        </section>
                    </AdminFormPanel>

                    <AdminFormPanel>
                        <section className="space-y-6">
                            <header>
                                <h2 className="text-lg font-medium text-gray-900">
                                    Log Out
                                </h2>

                                <p className="mt-1 text-sm text-gray-600">
                                    End your session on this device. You can sign in again anytime.
                                </p>
                            </header>

                            <form onSubmit={logOut}>
                                <PrimaryButton>
                                    Log Out
                                </PrimaryButton>
                            </form>
                        </section>
                    </AdminFormPanel>
                </div>
            </div>
        </AppLayout>
    );
}
