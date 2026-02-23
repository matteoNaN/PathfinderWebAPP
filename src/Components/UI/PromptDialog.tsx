import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

interface PromptOptions {
  title?: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  type?: 'text' | 'number';
}

interface PromptContextValue {
  prompt: (messageOrOptions: string | PromptOptions, defaultValue?: string) => Promise<string | null>;
}

const PromptContext = createContext<PromptContextValue | null>(null);

export function usePrompt(): PromptContextValue {
  const ctx = useContext(PromptContext);
  if (!ctx) throw new Error('usePrompt must be used within PromptProvider');
  return ctx;
}

export const PromptProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<(PromptOptions & { resolve: (value: string | null) => void }) | null>(null);
  const [inputValue, setInputValue] = useState('');
  const resolveRef = useRef<((value: string | null) => void) | null>(null);

  const prompt = useCallback((messageOrOptions: string | PromptOptions, defaultValue?: string): Promise<string | null> => {
    const options = typeof messageOrOptions === 'string'
      ? { message: messageOrOptions, defaultValue }
      : messageOrOptions;

    return new Promise<string | null>(resolve => {
      resolveRef.current = resolve;
      setInputValue(options.defaultValue || '');
      setDialog({ ...options, resolve });
    });
  }, []);

  const handleSubmit = () => {
    resolveRef.current?.(inputValue);
    resolveRef.current = null;
    setDialog(null);
  };

  const handleCancel = () => {
    resolveRef.current?.(null);
    resolveRef.current = null;
    setDialog(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
    if (e.key === 'Escape') handleCancel();
  };

  return (
    <PromptContext.Provider value={{ prompt }}>
      {children}
      {dialog && (
        <div className="dialog-overlay" onClick={handleCancel}>
          <div className="dialog-modal" onClick={e => e.stopPropagation()}>
            {dialog.title && <div className="dialog-title">{dialog.title}</div>}
            <div className="dialog-message">{dialog.message}</div>
            <input
              className="dialog-input"
              type={dialog.type || 'text'}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={dialog.placeholder}
              autoFocus
            />
            <div className="dialog-actions">
              <button className="btn btn-secondary dialog-btn" onClick={handleCancel}>
                Cancel
              </button>
              <button className="btn btn-primary dialog-btn" onClick={handleSubmit}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </PromptContext.Provider>
  );
};
