import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          role="alert"
          style={{
            padding: '24px',
            background: 'rgba(220, 50, 50, 0.1)',
            border: '1px solid rgba(220, 50, 50, 0.4)',
            borderRadius: '8px',
            color: '#fff',
            fontFamily: 'Segoe UI, Arial, sans-serif',
            maxWidth: '600px',
            margin: '20px auto',
          }}
        >
          <h3 style={{ marginTop: 0 }}>Qualcosa è andato storto.</h3>
          <p style={{ marginBottom: '12px' }}>
            Si è verificato un errore in questa parte dell'app. Prova a ricaricare la pagina.
          </p>
          {this.state.error && (
            <details style={{ marginBottom: '12px', fontSize: '12px', opacity: 0.8 }}>
              <summary>Dettagli tecnici</summary>
              <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {this.state.error.message}
              </pre>
            </details>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: '#0080ff',
              color: '#fff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            Ricarica
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
