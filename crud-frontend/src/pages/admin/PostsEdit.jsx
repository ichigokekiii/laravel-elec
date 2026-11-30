import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchBouquet } from '../../api/bouquets';
import BouquetForm from '../../components/BouquetForm';
import PhotoPreview from '../../components/PhotoPreview';
import { useFlash } from '../../context/FlashContext';
import AppLayout from '../../layouts/AppLayout';
import NotFound from '../errors/NotFound';

// copy of admin/posts/edit.blade.php
export default function PostsEdit() {
    const { id } = useParams();
    const [bouquet, setBouquet] = useState(null);
    const [missing, setMissing] = useState(false);
    const { showFlash } = useFlash();

    useEffect(() => {
        fetchBouquet(id)
            .then((body) => setBouquet(body.data))
            .catch((error) => {
                if (error.response?.status === 404) {
                    setMissing(true);
                } else {
                    showFlash('error', 'Could not load this bouquet. Please try again.');
                }
            });
    }, [id]);

    if (missing) {
        return <NotFound />;
    }

    return (
        <AppLayout header={<h2 className="font-playfair font-bold text-2xl text-gray-900 leading-tight">Edit bouquet</h2>}>
            <div className="py-12">
                <div className="max-w-3xl mx-auto sm:px-6 lg:px-8">
                    {/* the form fills its fields once, so it waits for the bouquet */}
                    {bouquet && (
                        <PhotoPreview>
                            <div className="bg-white overflow-hidden shadow-sm sm:rounded-[2rem] border border-gray-100">
                                <div className="p-6 sm:p-8">
                                    <BouquetForm bouquet={bouquet} />
                                </div>
                            </div>
                        </PhotoPreview>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
