import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchBouquet } from '../../api/bouquets';
import { useFlash } from '../../context/FlashContext';
import AppLayout from '../../layouts/AppLayout';
import NotFound from '../errors/NotFound';

// copy of posts/show.blade.php. blade used the gallery photo here, not the upload
export default function PostShow() {
    const { id } = useParams();
    const [post, setPost] = useState(null);
    const [missing, setMissing] = useState(false);
    const { showFlash } = useFlash();

    useEffect(() => {
        setPost(null);
        setMissing(false);
        fetchBouquet(id)
            .then((body) => setPost(body.data))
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

    if (!post) {
        return <AppLayout shell="max-w-4xl" />;
    }

    return (
        <AppLayout shell="max-w-4xl" header={<h2 className="font-playfair text-2xl font-bold text-gray-900 tracking-tight sm:text-3xl">{post.title}</h2>}>
            <div className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                <div className="max-w-4xl mx-auto w-full space-y-8">
                    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                        <img src={post.gallery_image_url} alt={post.title} className="h-72 w-full object-cover sm:h-80" />
                        <div className="space-y-5 p-8 sm:p-10 text-gray-900">
                            {/* one text node, like the blade line */}
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                {(post.category ?? 'Uncategorized') + (post.added_by ? ' · Added by ' + post.added_by : '')}
                            </p>
                            <p className="text-2xl font-semibold text-accent">{post.price_label}</p>
                            <p className="font-light leading-relaxed whitespace-pre-line text-gray-700">{post.body}</p>
                            <div className="flex flex-wrap gap-4 pt-2">
                                <Link to="/bouquets" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">Browse showcase</Link>
                                <Link to="/posts/submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-gray-600 hover:text-accent">Request a custom set</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
