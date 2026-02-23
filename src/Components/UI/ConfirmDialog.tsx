import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ConfirmContextValue {
  confirm: (messageOrOptions: string | ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (value: boolean) => void }) | null>(null);
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((messageOrOptions: string | ConfirmOptions): Promise<boolean> => {
    const options = typeof messageOrOptions === 'string'
      ? { message: messageOrOptions }
      : messageOrOptions;

    return new Promise<boolean>(resolve => {
      resolveRef.current = resolve;
      setDialog({ ...options, resolve });
    });
  }, []);

  const handleConfirm = () => {
    resolveRef.current?.(true);
    resolveRef.current = null;
    setDialog(null);
  };

  const handleCancel = () => {
    resolveRef.current?.(false);
    resolveRef.current = null;
    setDialog(null);
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div className="dialog-overlay" onClick={handleCancel}>
          <div className="dialog-modal" onClick={e => e.stopPropagation()}>
            {dialog.title && <div className="dialog-title">{dialog.title}</div>}
            <div className="dialog-message">{dialog.message}</div>
            <div className="dialog-actions">
              <button className="btn btn-secondary dialog-btn" onClick={handleCancel}>
                {dialog.cancelLabel || 'Cancel'}
              </button>
              <button
                className={`btn dialog-btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`}
                onClick={handleConfirm}
                autoFocus
              >
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};
