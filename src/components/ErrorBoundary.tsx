import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Safety net around the entire app: prevents any unexpected data quirk (e.g. cloud JSON edge cases)
 * from ever leaving the family stuck on a blank white screen!
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'שגיאה בלתי צפויה בטעינת המסך',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('[OrLaDaat ErrorBoundary]', error);
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: '#f7f5ef',
            fontFamily: 'Rubik, Heebo, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '480px',
              width: '100%',
              background: '#ffffff',
              borderRadius: '24px',
              padding: '28px',
              textAlign: 'center',
              boxShadow: '0 12px 36px rgba(15, 23, 42, 0.12)',
              border: '2px solid #e2e8f0',
            }}
          >
            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🌟</div>
            <h2 style={{ margin: '0 0 10px', color: '#145b82' }}>אופס! משהו קטן נתקע במסך הזה</h2>
            <p style={{ color: '#475569', margin: '0 0 18px', lineHeight: 1.6 }}>
              כל ההתקדמות, המטבעות והסנכרון בענן שמורים ובטוחים! לחצו כדי לחזור מיד לאפליקציה.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={this.handleRecover}
              >
                🔄 נסה שוב
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={this.handleReload}
              >
                🏠 חזרה למסך הראשי
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
