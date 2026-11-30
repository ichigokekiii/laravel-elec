import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiErrors } from '../api/axios';
import { fetchBouquets, fetchCategories } from '../api/bouquets';
import { useFlash } from '../context/FlashContext';

// every value the list understands. they live in the page url
const QUERY_KEYS = ['search', 'category', 'min_price', 'max_price', 'sort_by', 'sort_order', 'page'];

// loads one page of bouquets for the public showcase and the admin list.
// laravel does all searching, filtering and sorting
export default function useBouquetList(perPage) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [bouquets, setBouquets] = useState([]);
    const [meta, setMeta] = useState(null);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errors, setErrors] = useState({});
    const [reloadCount, setReloadCount] = useState(0);
    const lastRequest = useRef(0);
    const { showFlash } = useFlash();

    const query = {};
    QUERY_KEYS.forEach((key) => {
        query[key] = searchParams.get(key) ?? '';
    });
    const queryString = searchParams.toString();

    // keeps only the known, non-empty values
    function cleanParams(values) {
        const next = new URLSearchParams();
        QUERY_KEYS.forEach((key) => {
            if (values[key] !== undefined && values[key] !== null && values[key] !== '') {
                next.set(key, values[key]);
            }
        });
        return next;
    }

    // any change except the page itself starts again at page 1.
    // read from the real url, so a late search keeps a category picked meanwhile
    function setQuery(changes) {
        const onlyPage = Object.keys(changes).every((key) => key === 'page');
        const values = Object.fromEntries(new URLSearchParams(window.location.search));
        setSearchParams(cleanParams({ ...values, ...changes, page: onlyPage ? changes.page : '' }));
    }

    function resetQuery() {
        setSearchParams(new URLSearchParams());
    }

    function reload() {
        setReloadCount((count) => count + 1);
    }

    useEffect(() => {
        fetchCategories()
            .then((body) => setCategories(body.data))
            .catch(() => {});
    }, [reloadCount]);

    useEffect(() => {
        const requestId = ++lastRequest.current;
        const params = { per_page: perPage };
        QUERY_KEYS.forEach((key) => {
            if (query[key] !== '') {
                params[key] = query[key];
            }
        });

        // old rows stay on screen until the new ones arrive
        setLoading(true);

        fetchBouquets(params)
            .then((body) => {
                // a slower, older reply must not replace a newer one
                if (requestId !== lastRequest.current) {
                    return;
                }
                // the last row of the last page was removed: show the page before it
                if (body.data.length === 0 && body.meta.current_page > body.meta.last_page && body.meta.current_page > 1) {
                    setSearchParams(cleanParams({ ...query, page: body.meta.last_page > 1 ? body.meta.last_page : '' }), { replace: true });
                    return;
                }
                setBouquets(body.data);
                setMeta(body.meta);
                setErrors({});
                setLoading(false);
            })
            .catch((error) => {
                if (requestId !== lastRequest.current) {
                    return;
                }
                if (error.response?.status === 422) {
                    setErrors(apiErrors(error));
                } else {
                    showFlash('error', 'Could not load bouquets. Please try again.');
                }
                setLoading(false);
            });
    }, [queryString, perPage, reloadCount]);

    return { bouquets, meta, categories, query, loading, errors, setQuery, resetQuery, reload };
}
