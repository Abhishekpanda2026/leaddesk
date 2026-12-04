'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          backgroundColor: '#fafafa',
          padding: '16px',
        }}
      >
        <div
          style={{
            maxWidth: '400px',
            width: '100%',
            background: '#fff',
            border: '1px solid #e5e5e5',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '20px', margin: '0 0 8px' }}>
            LeadDesk encountered an error
          </h1>
          <p style={{ fontSize: '14px', color: '#666', margin: '0 0 20px' }}>
            Please reload the page or try again shortly.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              width: '100%',
              height: '44px',
              borderRadius: '8px',
              border: 'none',
              background: '#171717',
              color: '#fff',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
