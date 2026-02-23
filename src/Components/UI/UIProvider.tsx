import React from 'react';
import { ToastProvider } from './Toast';
import { ConfirmProvider } from './ConfirmDialog';
import { PromptProvider } from './PromptDialog';
import './UI.css';

const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <PromptProvider>
          {children}
        </PromptProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
};

export default UIProvider;
