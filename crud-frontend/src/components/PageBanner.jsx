// copy of components/page-banner.blade.php
export default function PageBanner({ title, script = null, eyebrow = null, className = '', children }) {
    return (
        <div className={'mb-10 max-w-4xl' + (className ? ' ' + className : '')}>
            {eyebrow && (
                <p className="text-sm font-semibold uppercase tracking-widest text-accent mb-4">
                    {eyebrow}
                </p>
            )}

            <h1 className="font-playfair font-bold text-5xl sm:text-6xl md:text-7xl leading-[1.02] tracking-tight text-gray-900">
                {title}
                {script && (
                    <>
                        {/* blade leaves a space between the title and the script word */}
                        {' '}
                        <span className="font-dancing font-normal text-6xl sm:text-7xl md:text-8xl text-accent leading-[0.92] -rotate-2 inline-block lg:ml-2 align-baseline">
                            {script}
                        </span>
                    </>
                )}
            </h1>

            {children && (
                <div className="mt-6 max-w-lg text-base md:text-lg font-light leading-relaxed text-gray-600 space-y-3">
                    {children}
                </div>
            )}
        </div>
    );
}
