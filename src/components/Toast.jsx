import { useEffect } from 'react';

// One toast slot for the whole page (contact form results).
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  return (
    <div aria-live="polite" className="toast-slot">
      {toast && (
        <p role="status" className={`toast toast-${toast.type}`}>
          {toast.message}
        </p>
      )}
    </div>
  );
}
