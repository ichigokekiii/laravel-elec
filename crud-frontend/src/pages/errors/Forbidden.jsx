import ErrorPage from './ErrorPage';

// laravel's 403 page with the message from the role middleware
export default function Forbidden() {
    return <ErrorPage title="Forbidden" code="403" message="You do not have access to this page." />;
}
