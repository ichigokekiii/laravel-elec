import { useEffect, useState } from 'react';
import InputError from './InputError';
import InputLabel from './InputLabel';
import TextInput from './TextInput';

const SELECT_CLASSES = 'mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-accent focus:ring-accent/15';

// search, filter and sort for both showcase lists. data-lab-new: the parity shots leave it out
export default function QueryBar({ query, categories, errors, onChange, onReset }) {
    // typed values wait 400 ms before they reach the url
    const [typed, setTyped] = useState({ search: query.search, min_price: query.min_price, max_price: query.max_price });

    // back button or reset changed the url: show those values
    useEffect(() => {
        setTyped({ search: query.search, min_price: query.min_price, max_price: query.max_price });
    }, [query.search, query.min_price, query.max_price]);

    useEffect(() => {
        const changes = {};
        ['search', 'min_price', 'max_price'].forEach((key) => {
            if (typed[key] !== query[key]) {
                changes[key] = typed[key];
            }
        });
        if (Object.keys(changes).length === 0) {
            return;
        }
        const timer = setTimeout(() => onChange(changes), 400);
        return () => clearTimeout(timer);
    }, [typed.search, typed.min_price, typed.max_price]);

    // price is whole pesos only, like the admin form
    function typePrice(key, value) {
        setTyped({ ...typed, [key]: value.split('.')[0].replace(/\D/g, '').slice(0, 16) });
    }

    // page and per_page errors have no field of their own
    const otherErrors = [...(errors.page ?? []), ...(errors.per_page ?? [])];

    const search = (
        <div>
            <InputLabel htmlFor="query-search">Search</InputLabel>
            <TextInput id="query-search" type="search" className="mt-2 block w-full" value={typed.search} maxLength={100} placeholder="Name or description" onChange={(event) => setTyped({ ...typed, search: event.target.value })} />
            <InputError className="mt-2" messages={errors.search} />
        </div>
    );
    const category = (
        <div>
            <InputLabel htmlFor="query-category">Category</InputLabel>
            <select id="query-category" className={SELECT_CLASSES} value={query.category} onChange={(event) => onChange({ category: event.target.value })}>
                <option value="">All categories</option>
                {categories.map((item) => (
                    <option key={item.id} value={String(item.id)}>{item.name}</option>
                ))}
            </select>
            <InputError className="mt-2" messages={errors.category} />
        </div>
    );
    const minPrice = (
        <div>
            <InputLabel htmlFor="query-min-price">Min price (₱)</InputLabel>
            <TextInput id="query-min-price" type="text" inputMode="numeric" maxLength={16} pattern="\d{1,16}" className="mt-2 block w-full" value={typed.min_price} placeholder="0" onChange={(event) => typePrice('min_price', event.target.value)} />
            <InputError className="mt-2" messages={errors.min_price} />
        </div>
    );
    const maxPrice = (
        <div>
            <InputLabel htmlFor="query-max-price">Max price (₱)</InputLabel>
            <TextInput id="query-max-price" type="text" inputMode="numeric" maxLength={16} pattern="\d{1,16}" className="mt-2 block w-full" value={typed.max_price} placeholder="Any" onChange={(event) => typePrice('max_price', event.target.value)} />
            <InputError className="mt-2" messages={errors.max_price} />
        </div>
    );
    const sortBy = (
        <div>
            <InputLabel htmlFor="query-sort-by">Sort by</InputLabel>
            <select id="query-sort-by" className={SELECT_CLASSES} value={query.sort_by} onChange={(event) => onChange({ sort_by: event.target.value })}>
                <option value="">Newest first</option>
                <option value="title">Name</option>
                <option value="price">Price</option>
                <option value="created_at">Date added</option>
            </select>
            <InputError className="mt-2" messages={errors.sort_by} />
        </div>
    );
    const direction = (
        <div>
            <InputLabel htmlFor="query-sort-order">Direction</InputLabel>
            <select id="query-sort-order" className={SELECT_CLASSES} value={query.sort_order || 'asc'} disabled={query.sort_by === ''} onChange={(event) => onChange({ sort_order: event.target.value })}>
                <option value="asc">Low to high, A to Z</option>
                <option value="desc">High to low, Z to A</option>
            </select>
            <InputError className="mt-2" messages={errors.sort_order} />
        </div>
    );
    const reset = (
        <button type="button" onClick={onReset} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-gray-200 bg-white px-5 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:text-accent transition">
            Reset
        </button>
    );

    // two rows in a card, the same card as the admin list. phones stack every field
    return (
        <div data-lab-new className="bg-white overflow-hidden shadow-sm sm:rounded-[2rem] border border-gray-100 p-6 sm:p-8 space-y-5">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                {search}
                {category}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {minPrice}
                {maxPrice}
                {sortBy}
                {direction}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
                <InputError className="mr-auto" messages={otherErrors} />
                {reset}
            </div>
        </div>
    );
}
