import { useEffect, useId, useRef } from 'react';
import './Modal.css';

export default function Modal({ open, title, danger = false, wide = false, busy = false, closeOnBackdrop = true, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function onDialogCancel(e) {
    e.preventDefault();
    if (!busy) onClose();
  }

  function onBackdropClick(e) {
    if (closeOnBackdrop && e.target === ref.current && !busy) onClose();
  }

  return (
    <dialog
      ref={ref}
      className={['dialog', danger && 'is-danger', wide && 'dialog--wide'].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      onCancel={onDialogCancel}
      onClick={onBackdropClick}
    >
      {open && (
        <div className="dialog-body">
          <h2 id={titleId} className="dialog-title">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
