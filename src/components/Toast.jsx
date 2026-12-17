import { useEffect } from 'react';

// One toast slot for the whole page: form results and "achievement unlocked" spell casts.
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, toast.type === 'achievement' ? 2800 : 5000);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  return (
    <div aria-live="polite" className="toast-slot">
      {toast && (
        <p role="status" className={`toast toast-${toast.type}`}>
          {toast.type === 'achievement' && <b>Achievement unlocked</b>}
          {toast.message}
        </p>
      )}
    </div>
  );
}
