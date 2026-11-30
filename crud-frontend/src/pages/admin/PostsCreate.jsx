import BouquetForm from '../../components/BouquetForm';
import AppLayout from '../../layouts/AppLayout';

// copy of admin/posts/create.blade.php
export default function PostsCreate() {
    return (
        <AppLayout header={<h2 className="font-playfair font-bold text-2xl text-gray-900 leading-tight">Add bouquet</h2>}>
            <div className="py-12">
                <div className="max-w-3xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-[2rem] border border-gray-100">
                        <div className="p-8">
                            <BouquetForm bouquet={null} />
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
