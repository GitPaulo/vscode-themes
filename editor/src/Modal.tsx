import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  /** Interrupts to ask for confirmation or to say that something is not possible. */
  isAlert?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A dialog that blocks the page. The browser keeps focus inside, and returns it to where it was afterwards. */
export function Modal({ title, isAlert, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  // A layout effect, because focus only returns if the dialog closes before it is removed.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    // The event arrives late, so the dialog may have been opened again since.
    <dialog
      ref={ref}
      className="modal"
      role={isAlert ? 'alertdialog' : undefined}
      aria-labelledby={id}
      onClose={(e) => !e.currentTarget.open && onClose()}
      onKeyDown={(e) => {
        // Browsers do this too, but embedded ones not always.
        if (e.key !== 'Escape') return;
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}
