import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ConfirmContext = createContext(null);

/**
 * Asks a question in the site's own dialog: `if (!(await confirm({ title, text, action }))) return;`
 */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [question, setQuestion] = useState(null);

  const confirm = useCallback(
    (options) => new Promise((resolve) => setQuestion({ ...options, resolve })),
    []
  );

  const answer = (value) => {
    question.resolve(value);
    setQuestion(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {question && <ConfirmDialog {...question} onAnswer={answer} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ title, text, action, onAnswer }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // Runs before the form behind this dialog sees the key, so Esc closes only the question
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onAnswer(false);
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onAnswer]);

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onCancel={(e) => {
        e.preventDefault();
        onAnswer(false);
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-card text-text font-mono border border-border rounded-xl shadow-2xl p-6 backdrop:bg-black/75"
    >
      <h3 id="confirm-title" className="text-lg font-bold break-words">{title}</h3>
      <p id="confirm-text" className="text-xs text-muted mt-2 leading-relaxed">{text}</p>
      <div className="flex flex-wrap justify-end gap-3 mt-6">
        <button
          type="button"
          autoFocus
          onClick={() => onAnswer(false)}
          className="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-text hover:border-accent/50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onAnswer(true)}
          className="px-5 py-2 rounded-lg bg-red text-bg text-sm font-bold hover:opacity-90 transition-opacity"
        >
          {action}
        </button>
      </div>
    </dialog>
  );
}
