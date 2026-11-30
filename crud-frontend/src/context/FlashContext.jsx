import { createContext, useContext, useEffect, useRef, useState } from 'react';

const FlashContext = createContext(null);

// the text blade showed for any validation error
export const FIX_FIELDS = 'Please fix the highlighted fields.';

// the toast lives here, not in a page, so it stays through a page change
export function FlashProvider({ children }) {
    const [flash, setFlash] = useState(null);
    const nextId = useRef(1);

    function showFlash(kind, text) {
        setFlash({ id: nextId.current++, kind, text, hiding: false });
    }

    function hideFlash() {
        setFlash((current) => (current ? { ...current, hiding: true } : current));
    }

    // 4 seconds on screen, like the blade toast
    useEffect(() => {
        if (!flash || flash.hiding) {
            return;
        }
        const timer = setTimeout(hideFlash, 4000);
        return () => clearTimeout(timer);
    }, [flash?.id, flash?.hiding]);

    // then a 300 ms fade before it is removed
    useEffect(() => {
        if (!flash?.hiding) {
            return;
        }
        const timer = setTimeout(() => setFlash(null), 300);
        return () => clearTimeout(timer);
    }, [flash?.id, flash?.hiding]);

    return (
        <FlashContext.Provider value={{ flash, showFlash, hideFlash }}>
            {children}
        </FlashContext.Provider>
    );
}

export function useFlash() {
    return useContext(FlashContext);
}
