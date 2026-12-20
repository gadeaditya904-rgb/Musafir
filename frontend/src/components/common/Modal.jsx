import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

/**
 * Accessible native <dialog> Modal compliant with modern web guidelines.
 */
export function Modal({
  open,
  onClose,
  title,
  size = 'md',
  footer,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose?.();
  };

  const handleBackdropClick = (e) => {
    const el = dialogRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const outside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (outside) {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`wt-dialog ${size === 'lg' ? 'wt-dialog-lg' : ''}`}
      aria-labelledby={titleId}
      onClose={handleClose}
      onPointerDown={(e) => {
        dialogRef.current._downOutside =
          e.target === dialogRef.current && handleBackdropClick;
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          handleBackdropClick(e);
        }
      }}
    >
      <div className="wt-dialog-header">
        <h1 id={titleId} className="wt-dialog-title">
          {title}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Close modal"
          onClick={handleClose}
        >
          <X size={18} />
        </Button>
      </div>
      <div className="wt-dialog-body">{children}</div>
      {footer && <div className="wt-dialog-footer">{footer}</div>}
    </dialog>
  );
}
