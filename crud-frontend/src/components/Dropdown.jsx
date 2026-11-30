import { useEffect, useRef, useState } from 'react';

// the alpine transition classes, one string per step
const STEP_CLASSES = {
    'enter-start': ' transition ease-out duration-200 opacity-0 scale-95',
    'enter-end': ' transition ease-out duration-200 opacity-100 scale-100',
    open: '',
    'leave-start': ' transition ease-in duration-75 opacity-100 scale-100',
    'leave-end': ' transition ease-in duration-75 opacity-0 scale-95',
};

// copy of components/dropdown.blade.php (only align right and width 48 are used)
export default function Dropdown({ trigger, children }) {
    const [step, setStep] = useState('closed');
    const box = useRef(null);
    const isOpen = step === 'enter-start' || step === 'enter-end' || step === 'open';

    function open() {
        setStep('enter-start');
        requestAnimationFrame(() => requestAnimationFrame(() => setStep('enter-end')));
        setTimeout(() => setStep((s) => (s === 'enter-end' ? 'open' : s)), 200);
    }

    function close() {
        setStep('leave-start');
        requestAnimationFrame(() => requestAnimationFrame(() => setStep('leave-end')));
        setTimeout(() => setStep((s) => (s === 'leave-end' ? 'closed' : s)), 75);
    }

    // click outside closes it
    useEffect(() => {
        if (!isOpen) {
            return;
        }
        function onDown(event) {
            if (box.current && !box.current.contains(event.target)) {
                close();
            }
        }
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [isOpen]);

    return (
        <div className="relative" ref={box}>
            <div onClick={() => (isOpen ? close() : open())}>
                {trigger}
            </div>

            {step !== 'closed' && (
                <div
                    className={'absolute z-50 mt-2 w-48 rounded-md shadow-lg ltr:origin-top-right rtl:origin-top-left end-0' + STEP_CLASSES[step]}
                    onClick={() => close()}
                >
                    <div className="rounded-md ring-1 ring-black ring-opacity-5 py-1 bg-white">
                        {children}
                    </div>
                </div>
            )}
        </div>
    );
}
