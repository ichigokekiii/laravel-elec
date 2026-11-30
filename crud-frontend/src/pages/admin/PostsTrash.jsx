import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchTrash, forceDeleteBouquet, restoreBouquet } from '../../api/bouquets';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import PhotoPreview, { PhotoThumb } from '../../components/PhotoPreview';
import { useFlash } from '../../context/FlashContext';
import AppLayout from '../../layouts/AppLayout';

// copy of admin/posts/trash.blade.php
export default function PostsTrash() {
    const [searchParams, setSearchParams] = useSearchParams();
    const page = searchParams.get('page') ?? '';
    const [bouquets, setBouquets] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(true);
    const [reloadCount, setReloadCount] = useState(0);
    const [toDelete, setToDelete] = useState(null);
    const lastRequest = useRef(0);
    const { showFlash } = useFlash();

    useEffect(() => {
        const requestId = ++lastRequest.current;
        setLoading(true);
        fetchTrash(page || undefined)
            .then((body) => {
                if (requestId !== lastRequest.current) {
                    return;
                }
                // the last row of the last page was removed: show the page before it
                if (body.data.length === 0 && body.meta.current_page > body.meta.last_page && body.meta.current_page > 1) {
                    setSearchParams(body.meta.last_page > 1 ? { page: String(body.meta.last_page) } : {}, { replace: true });
                    return;
                }
                setBouquets(body.data);
                setMeta(body.meta);
                setLoading(false);
            })
            .catch(() => {
                if (requestId !== lastRequest.current) {
                    return;
                }
                showFlash('error', 'Could not load the trash. Please try again.');
                setLoading(false);
            });
    }, [page, reloadCount]);

    async function restore(event, bouquet) {
        event.preventDefault();
        try {
            const body = await restoreBouquet(bouquet.id);
            showFlash('success', body.message);
        } catch {
            showFlash('error', 'Could not restore the bouquet. Please try again.');
        }
        setReloadCount((count) => count + 1);
    }

    async function confirmDelete() {
        const bouquet = toDelete;
        setToDelete(null);
        try {
            const body = await forceDeleteBouquet(bouquet.id);
            showFlash('success', body.message);
        } catch {
            showFlash('error', 'Could not delete the bouquet. Please try again.');
        }
        setReloadCount((count) => count + 1);
    }

    return (
        <AppLayout
            header={(
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-playfair font-bold text-2xl text-gray-900 leading-tight">Trash</h2>
                    <Link to="/admin/posts" className="inline-flex min-h-11 items-center text-sm text-gray-600 hover:text-accent">Back to showcase</Link>
                </div>
            )}
        >
            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    <PhotoPreview>
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-[2rem] border border-gray-100">
                            <div className="p-6 sm:p-8 text-gray-900 space-y-3">
                                {bouquets.map((bouquet) => (
                                    <div key={bouquet.id} className="rounded-[1.5rem] border border-gray-100 px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <PhotoThumb src={bouquet.image_url} title={bouquet.title} />
                                            <div className="min-w-0">
                                                <p className="font-playfair text-base sm:text-lg font-semibold truncate">{bouquet.title}</p>
                                                <p className="text-sm text-gray-600">{'Deleted ' + bouquet.deleted_human}</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-4 shrink-0">
                                            <form onSubmit={(event) => restore(event, bouquet)}>
                                                <button type="submit" className="inline-flex items-center min-h-11 text-xs font-semibold uppercase tracking-wide text-accent hover:underline">Restore</button>
                                            </form>
                                            <button
                                                type="button"
                                                className="inline-flex items-center min-h-11 text-xs font-semibold uppercase tracking-wide text-red-700 hover:underline"
                                                onClick={() => setToDelete(bouquet)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {!loading && bouquets.length === 0 && (
                                    <p className="text-gray-600">Trash is empty.</p>
                                )}
                            </div>
                        </div>
                    </PhotoPreview>

                    <Pagination meta={meta} onPage={(next) => setSearchParams({ page: String(next) })} />
                </div>
            </div>

            <ConfirmDialog
                open={toDelete !== null}
                title="Delete this bouquet?"
                text={toDelete && (
                    <>
                        <span className="font-semibold text-gray-900">{toDelete.title}</span>
                        {' and its photo will be removed. This cannot be undone.'}
                    </>
                )}
                confirmLabel="Delete"
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </AppLayout>
    );
}
