import { useState } from 'react';
import { apiErrors } from '../../api/axios';
import { sendContact } from '../../api/site';
import InputError from '../../components/InputError';
import InputLabel from '../../components/InputLabel';
import PageBanner from '../../components/PageBanner';
import PrimaryButton from '../../components/PrimaryButton';
import TextInput from '../../components/TextInput';
import { FIX_FIELDS, useFlash } from '../../context/FlashContext';
import SiteLayout from '../../layouts/SiteLayout';

const EMPTY = { name: '', email: '', message: '' };
const LABEL = 'text-[10px] font-bold uppercase tracking-widest text-gray-500';
const FIELD = 'mt-2 block w-full rounded-lg border-gray-300 bg-gray-50 focus:border-accent focus:ring-accent/15';

// copy of pages/contact.blade.php
export default function Contact() {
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
            const body = await sendContact(form);
            // blade redirected back: empty fields, toast, top of the page, nothing focused
            document.activeElement?.blur();
            setForm(EMPTY);
            setErrors({});
            showFlash('success', body.message);
            window.scrollTo(0, 0);
        } catch (error) {
            if (error.response?.status === 422) {
                // typed values stay, errors go under each field
                document.activeElement?.blur();
                setErrors(apiErrors(error));
                showFlash('error', FIX_FIELDS);
            } else {
                showFlash('error', 'Could not send your message. Please try again.');
            }
        }
        setSending(false);
    }

    return (
        <SiteLayout title="Contact">
            <section className="bg-page pt-24 md:pt-28 pb-24 px-6 md:px-12">
                <div className="max-w-content mx-auto grid gap-12 lg:grid-cols-2">
                    <div>
                        <PageBanner eyebrow="Say hello" title="Contact" script="Petal Express">
                            <p>Ask about delivery areas, custom orders, or school event packages.</p>
                        </PageBanner>
                    </div>

                    <div>
                        <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
                            <form onSubmit={submit} className="space-y-5">
                                {/* blade's hidden @csrf input came first, so space-y-5 gave this field a top margin too */}
                                <div className="mt-5">
                                    <InputLabel htmlFor="name" className={LABEL}>Name</InputLabel>
                                    <TextInput id="name" name="name" type="text" className={FIELD} value={form.name} onChange={change} required />
                                    <InputError className="mt-2" messages={errors.name} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="email" className={LABEL}>Email</InputLabel>
                                    <TextInput id="email" name="email" type="email" className={FIELD} value={form.email} onChange={change} required />
                                    <InputError className="mt-2" messages={errors.email} />
                                </div>

                                <div>
                                    <InputLabel htmlFor="message" className={LABEL}>Message</InputLabel>
                                    <textarea
                                        id="message"
                                        name="message"
                                        rows="5"
                                        className="mt-2 block w-full rounded-lg border-gray-300 bg-gray-50 shadow-sm focus:border-accent focus:ring-accent/15"
                                        value={form.message}
                                        onChange={change}
                                        required
                                    />
                                    <InputError className="mt-2" messages={errors.message} />
                                </div>

                                <PrimaryButton className="w-full">
                                    Send message
                                </PrimaryButton>
                            </form>
                        </div>
                    </div>
                </div>
            </section>
        </SiteLayout>
    );
}
