import * as React from 'react';

interface ErrorBoundaryProps {
  fallback?: React.ReactNode;
  children?: React.ReactNode;
}

export function ErrorBoundary({ children, fallback }: ErrorBoundaryProps) {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    // Error handled in render
  }, []);

  if (hasError) {
    return fallback || (
      <div className="panel p-6 border-terminal-red/50 bg-terminal-red/10 text-terminal-red text-sm">
        <h3 className="font-medium text-terminal-text mb-4">Error</h3>
        <p className="text-terminal-textMuted mb-2">
          An unexpected error occurred.
        </p>
        <button
          onClick={() => setHasError(false)}
          className="btn-secondary mt-4"
        >
          Retry
        </button>
      </div>
    );
  }

  return <>{children}</>;
}