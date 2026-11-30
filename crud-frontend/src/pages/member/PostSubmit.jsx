import { useState } from 'react';
import { apiErrors } from '../../api/axios';
import { sendCustomOrder } from '../../api/site';
import AdminFormPanel from '../../components/AdminFormPanel';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import { FIX_FIELDS, useFlash } from '../../context/FlashContext';
import AppLayout from '../../layouts/AppLayout';

const EMPTY = { title: '', body: '' };

// copy of posts/submit.blade.php
export default function PostSubmit() {
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);
    const { showFlash } = useFlash();

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function submit(event) {
        event.preventDefault();
        if (sending) {
            return;
        }
        setSending(true);
        try {
            const body = await sendCustomOrder(form);
            // blade redirected back: empty fields, toast, top of the page, nothing focused
            document.activeElement?.blur();
            setForm(EMPTY);
            setErrors({});
            showFlash('success', body.message);
            window.scrollTo(0, 0);
        } catch (error) {
            if (error.response?.status === 422) {
                document.activeElement?.blur();
                setErrors(apiErrors(error));
                showFlash('error', FIX_FIELDS);
            } else {
                showFlash('error', 'Could not send your request. Please try again.');
            }
        }
        setSending(false);
    }

    return (
        <AppLayout
            shell="max-w-4xl"
            header={(
                <>
                    <h2 className="font-playfair text-2xl font-bold text-gray-900 tracking-tight sm:text-3xl">Custom order</h2>
                    <p className="mt-3 text-center text-sm text-gray-600 sm:text-left">
                        Tell us what you have in mind. We will email you with options and timing.
                    </p>
                </>
            )}
        >
            <div className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                <div className="max-w-4xl mx-auto w-full">
                    <AdminFormPanel>
                        <form onSubmit={submit} className="space-y-6">
                            {/* blade's hidden @csrf input came first, so space-y-6 gave this field a top margin too */}
                            <div className="mt-6">
                                <InputLabel htmlFor="title">Occasion or set name</InputLabel>
                                <TextInput id="title" name="title" type="text" className="mt-2 block w-full" value={form.title} onChange={change} required />
                                <InputError className="mt-2" messages={errors.title} />
                            </div>

                            <div>
                                <InputLabel htmlFor="body">Details</InputLabel>
                                <textarea
                                    id="body"
                                    name="body"
                                    rows="6"
                                    className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-accent focus:ring-accent/15"
                                    value={form.body}
                                    onChange={change}
                                    required
                                    placeholder="Colors, budget, delivery date…"
                                />
                                <InputError className="mt-2" messages={errors.body} />
                            </div>

                            <div className="pt-2">
                                <PrimaryButton className="min-h-11">Send request</PrimaryButton>
                            </div>
                        </form>
                    </AdminFormPanel>
                </div>
            </div>
        </AppLayout>
    );
}
