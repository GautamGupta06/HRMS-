import { useState, useEffect } from 'react';

export function usePersistentTab(storageKey, defaultTab, validTabs = []) {
    const [tab, setTab] = useState(() => {
        const stored = localStorage.getItem(storageKey);
        if (stored && (validTabs.length === 0 || validTabs.includes(stored))) {
            return stored;
        }
        return defaultTab;
    });

    useEffect(() => {
        if (tab) {
            localStorage.setItem(storageKey, tab);
        }
    }, [tab, storageKey]);

    return [tab, setTab];
}
