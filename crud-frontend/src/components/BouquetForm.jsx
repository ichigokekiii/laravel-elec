import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiErrors } from '../api/axios';
import { createBouquet, fetchCategories, updateBouquet } from '../api/bouquets';
import { FIX_FIELDS, useFlash } from '../context/FlashContext';
import InputError from './InputError';
import InputLabel from './InputLabel';
import { PhotoThumb } from './PhotoPreview';
import PrimaryButton from './PrimaryButton';
import TextInput from './TextInput';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const TOO_BIG = 'The photo must be 3 MB or smaller.';

// the same checks and messages as PostRequest, so nothing bad is sent
function checkForm(form, photo, isEdit) {
    const errors = {};
    if (form.title.trim() === '') {
        errors.title = ['Please give the bouquet a name.'];
    }
    if (form.price.trim() === '') {
        errors.price = ['Please add a price.'];
    } else if (!/^\d{1,16}$/.test(form.price.trim())) {
        errors.price = ['Use up to 16 digits, with no decimals.'];
    }
    if (form.category_id === '') {
        errors.category_id = ['Please pick a category.'];
    }
    if (form.body.trim() === '') {
        errors.body = ['Please add a short description.'];
    }
    if (!photo) {
        if (!isEdit) {
            errors.image = ['Please upload a photo for this bouquet.'];
        }
    } else if (!PHOTO_TYPES.includes(photo.type)) {
        errors.image = ['Use JPG, PNG, or WebP.'];
    } else if (photo.size > MAX_PHOTO_BYTES) {
        errors.image = [TOO_BIG];
    }
    return errors;
}

// the add and edit forms from admin/posts/create and edit.blade.php.
// bouquet is null when adding. edit must sit inside <PhotoPreview> for the thumb
export default function BouquetForm({ bouquet }) {
    const isEdit = Boolean(bouquet);
    const [form, setForm] = useState({
        title: bouquet?.title ?? '',
        // price stays text, big prices do not fit a js number
        price: bouquet?.price ?? '',
        category_id: bouquet?.category_id ? String(bouquet.category_id) : '',
        body: bouquet?.body ?? '',
    });
    const [photo, setPhoto] = useState(null);
    const [categories, setCategories] = useState([]);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const { showFlash } = useFlash();
    const navigate = useNavigate();

    useEffect(() => {
        fetchCategories()
            .then((body) => setCategories(body.data))
            .catch(() => showFlash('error', 'Could not load the categories. Please try again.'));
    }, []);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    // whole pesos only, like blade's oninput
    function changePrice(event) {
        setForm({ ...form, price: event.target.value.split('.')[0].replace(/\D/g, '').slice(0, 16) });
    }

    function showErrors(list) {
        document.activeElement?.blur();
        setErrors(list);
        showFlash('error', FIX_FIELDS);
    }

    async function submit(event) {
        event.preventDefault();
        if (saving) {
            return;
        }

        const found = checkForm(form, photo, isEdit);
        if (Object.keys(found).length > 0) {
            showErrors(found);
            return;
        }

        const data = new FormData();
        data.append('title', form.title);
        data.append('price', form.price);
        data.append('category_id', form.category_id);
        data.append('body', form.body);
        if (photo) {
            data.append('image', photo);
        }

        setSaving(true);
        try {
            const body = isEdit ? await updateBouquet(bouquet.id, data) : await createBouquet(data);
            // blade redirected to the list with the message
            showFlash('success', body.message);
            navigate('/admin/posts');
            return;
        } catch (error) {
            const status = error.response?.status;
            if (status === 422) {
                showErrors(apiErrors(error));
            } else if (status === 413) {
                showErrors({ image: [TOO_BIG] });
            } else {
                showFlash('error', 'Could not save the bouquet. Please try again.');
            }
        }
        setSaving(false);
    }

    // edit is a little tighter than add, as in the two blade files
    const gap = isEdit ? 'mt-1.5' : 'mt-2';

    // blade's hidden @csrf (and @method) inputs came first, so space-y also gave the first field a top margin.
    // novalidate: our checks show laravel's messages instead of the browser bubbles
    return (
        <form onSubmit={submit} noValidate className={isEdit ? 'space-y-4' : 'space-y-5'}>
            <div className={isEdit ? 'mt-4' : 'mt-5'}>
                <InputLabel htmlFor="title">Name</InputLabel>
                <TextInput id="title" name="title" type="text" className={gap + ' block w-full'} value={form.title} onChange={change} required />
                <InputError className="mt-2" messages={errors.title} />
            </div>

            <div>
                <InputLabel htmlFor="price">Price</InputLabel>
                <div className={gap + ' flex rounded-md shadow-sm'}>
                    <span className="inline-flex items-center rounded-l-md border border-gray-300 bg-gray-50 px-3 text-sm font-semibold text-accent">₱</span>
                    <TextInput
                        id="price"
                        name="price"
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        pattern="\d{1,16}"
                        className="block w-full"
                        value={form.price}
                        placeholder={isEdit ? undefined : '1299'}
                        required
                        onChange={changePrice}
                    />
                </div>
                <p className="mt-1 text-xs text-gray-500">Up to 16 digits. No decimals. Saved with ₱ on the showcase.</p>
                <InputError className="mt-2" messages={errors.price} />
            </div>

            <div>
                <InputLabel htmlFor="category_id">Category</InputLabel>
                <select id="category_id" name="category_id" className={gap + ' block w-full rounded-md border-gray-300 shadow-sm focus:border-accent focus:ring-accent/15'} value={form.category_id} onChange={change} required>
                    <option value="">Pick a category</option>
                    {categories.map((category) => (
                        <option key={category.id} value={String(category.id)}>{category.name}</option>
                    ))}
                </select>
                <InputError className="mt-2" messages={errors.category_id} />
            </div>

            <div>
                <InputLabel htmlFor="body">Description</InputLabel>
                <textarea id="body" name="body" rows={isEdit ? 4 : 6} className={gap + ' block w-full rounded-md border-gray-300 shadow-sm focus:border-accent focus:ring-accent/15'} value={form.body} onChange={change} required />
                <InputError className="mt-2" messages={errors.body} />
            </div>

            <div>
                <InputLabel htmlFor="image">Photo</InputLabel>
                {isEdit && bouquet.image && (
                    <div className="mt-2 flex items-center gap-3">
                        <PhotoThumb src={bouquet.image_url} title={bouquet.title} size="lg" />
                        <p className="text-xs text-gray-500">Click the photo to preview the watermark. Leave the file empty to keep this photo.</p>
                    </div>
                )}
                <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-sm text-gray-700" required={!isEdit} onChange={(event) => setPhoto(event.target.files[0] ?? null)} />
                <p className="mt-1 text-xs text-gray-500">{isEdit ? 'JPG, PNG, or WebP. Max 3 MB.' : 'JPG, PNG, or WebP. Max 3 MB. Resized with the petal express watermark.'}</p>
                <InputError className="mt-2" messages={errors.image} />
            </div>

            <div className={isEdit ? 'flex flex-wrap items-center gap-3 pt-1' : 'flex flex-wrap items-center gap-3'}>
                <PrimaryButton className="min-h-11" disabled={saving}>{isEdit ? 'Save changes' : 'Save bouquet'}</PrimaryButton>
                <Link to="/admin/posts" className="inline-flex min-h-11 items-center text-sm text-gray-600 hover:text-accent">Cancel</Link>
            </div>
        </form>
    );
}
