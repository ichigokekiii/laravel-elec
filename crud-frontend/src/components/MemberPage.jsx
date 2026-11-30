import AppLayout from '../layouts/AppLayout';

// copy of components/member-page.blade.php
export default function MemberPage({ heading, intro = null, children }) {
    return (
        <AppLayout
            shell="max-w-4xl"
            header={(
                <div className="max-w-4xl w-full">
                    <h2 className="font-playfair text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{heading}</h2>
                    {intro && (
                        <p className="mt-3 text-center text-sm text-gray-600 leading-relaxed sm:text-left sm:text-base max-w-[65ch]">
                            {intro}
                        </p>
                    )}
                </div>
            )}
        >
            <div className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                <div className="max-w-4xl mx-auto w-full space-y-8">
                    {children}
                </div>
            </div>
        </AppLayout>
    );
}
