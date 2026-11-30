import Pagination from '../../components/Pagination';
import QueryBar from '../../components/QueryBar';
import ShowcaseListItem from '../../components/ShowcaseListItem';
import useBouquetList from '../../hooks/useBouquetList';
import SiteLayout from '../../layouts/SiteLayout';

// stub. task 6 ports pages/bouquets-index.blade.php. the list is wired so the task 5 checks can run
export default function BouquetsIndex() {
    const list = useBouquetList(9);

    return (
        <SiteLayout title="Showcase">
            <h1>Showcase</h1>
            <QueryBar query={list.query} categories={list.categories} errors={list.errors} onChange={list.setQuery} onReset={list.resetQuery} />
            <ul>
                {list.bouquets.map((bouquet) => (
                    <ShowcaseListItem
                        key={bouquet.id}
                        href={`/bouquets/${bouquet.id}`}
                        title={bouquet.title}
                        image={bouquet.image_url}
                        meta={bouquet.category ?? 'Collection'}
                        subline={bouquet.price_label}
                    />
                ))}
            </ul>
            <Pagination meta={list.meta} onPage={(page) => list.setQuery({ page })} />
        </SiteLayout>
    );
}
