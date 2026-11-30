import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteBouquet, fetchTrash } from '../../api/bouquets';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import PhotoPreview, { PhotoThumb } from '../../components/PhotoPreview';
import QueryBar from '../../components/QueryBar';
import { useFlash } from '../../context/FlashContext';
import useBouquetList from '../../hooks/useBouquetList';
import AppLayout from '../../layouts/AppLayout';

// copy of admin/posts/index.blade.php plus the query bar and a delete confirm
export default function PostsIndex() {
    const list = useBouquetList(10);
    const [trashCount, setTrashCount] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const { showFlash } = useFlash();

    function loadTrashCount() {
        fetchTrash(1)
            .then((body) => setTrashCount(body.meta.total))
            .catch(() => {});
    }

    useEffect(loadTrashCount, []);

    function askDelete(event, bouquet) {
        event.preventDefault();
        setToDelete(bouquet);
    }

    async function confirmDelete() {
        const bouquet = toDelete;
        setToDelete(null);
        try {
            const body = await deleteBouquet(bouquet.id);
            showFlash('success', body.message);
        } catch {
            showFlash('error', 'Could not delete the bouquet. Please try again.');
        }
        // the hook steps back a page when this was the last row
        list.reload();
        loadTrashCount();
    }

    return (
        <AppLayout
            header={(
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-playfair font-bold text-2xl text-gray-900 leading-tight">Showcase</h2>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link to="/admin/posts/trash" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-gray-200 bg-white px-5 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:text-accent transition">
                            {trashCount === null ? 'Trash' : `Trash (${trashCount})`}
                        </Link>
                        <Link
                            to="/admin/posts/create"
                            className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-gray-900 text-white px-6 text-xs font-semibold uppercase tracking-wide border-2 border-gray-900 hover:bg-transparent hover:text-gray-900 transition"
                        >
                            Add bouquet
                        </Link>
                    </div>
                </div>
            )}
        >
            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    {/* new for the lab. space-y-6 spaces every child the same, so the page is blade's without it */}
                    <QueryBar query={list.query} categories={list.categories} errors={list.errors} onChange={list.setQuery} onReset={list.resetQuery} />

                    <PhotoPreview>
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-[2rem] border border-gray-100">
                            <div className="p-6 sm:p-8 text-gray-900 space-y-3">
                                {list.bouquets.map((bouquet) => (
                                    <div key={bouquet.id} className="rounded-[1.5rem] border border-gray-100 px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <PhotoThumb src={bouquet.image_url} title={bouquet.title} />
                                            <div className="min-w-0">
                                                <p className="font-playfair text-base sm:text-lg font-semibold truncate">{bouquet.title}</p>
                                                <p className="text-sm text-accent font-semibold">{bouquet.price_label}</p>
                                                {/* one text node, like the blade line */}
                                                <p className="text-sm text-gray-600">
                                                    {(bouquet.category ?? 'No category') + (bouquet.added_by ? ' · Added by ' + bouquet.added_by : '')}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-4 shrink-0">
                                            <Link to={`/bouquets/${bouquet.id}`} className="inline-flex items-center min-h-11 text-xs font-semibold uppercase tracking-wide text-gray-600 hover:text-accent">View</Link>
                                            <Link to={`/admin/posts/${bouquet.id}/edit`} className="inline-flex items-center min-h-11 text-xs font-semibold uppercase tracking-wide text-accent hover:underline">Edit</Link>
                                            <form onSubmit={(event) => askDelete(event, bouquet)}>
                                                <button type="submit" className="inline-flex items-center min-h-11 text-xs font-semibold uppercase tracking-wide text-red-700 hover:underline">Delete</button>
                                            </form>
                                        </div>
                                    </div>
                                ))}
                                {!list.loading && list.bouquets.length === 0 && (
                                    <p className="text-gray-600">No bouquets in the showcase yet.</p>
                                )}
                            </div>
                        </div>
                    </PhotoPreview>

                    <Pagination meta={list.meta} onPage={(page) => list.setQuery({ page })} />
                </div>
            </div>

            {/* new for the lab: blade deleted with no question */}
            <ConfirmDialog
                open={toDelete !== null}
                title="Move this bouquet to Trash?"
                text={toDelete && (
                    <>
                        <span className="font-semibold text-gray-900">{toDelete.title}</span>
                        {' moves to Trash. You can restore it from there.'}
                    </>
                )}
                confirmLabel="Move to Trash"
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </AppLayout>
    );
}
