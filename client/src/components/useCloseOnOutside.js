import { useEffect } from 'react';

export default function useCloseOnOutside(open, close, selector) {
  useEffect(() => {
    if (!open) return undefined;
    const onEvent = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest(selector)) close();
    };
    document.addEventListener('mousedown', onEvent);
    document.addEventListener('keydown', onEvent);
    return () => {
      document.removeEventListener('mousedown', onEvent);
      document.removeEventListener('keydown', onEvent);
    };
  }, [open, close, selector]);
}
