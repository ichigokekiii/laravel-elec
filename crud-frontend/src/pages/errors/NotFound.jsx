import ErrorPage from './ErrorPage';

// laravel's 404 page
export default function NotFound() {
    return <ErrorPage title="Not Found" code="404" message="Not Found" />;
}
