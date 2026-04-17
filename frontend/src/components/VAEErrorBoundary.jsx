import React from 'react';

export default class VAEErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('VAEErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="panel flex flex-col items-center justify-center h-full gap-3 p-6"
          style={{ background: 'var(--bg-card)' }}>
          <div className="text-3xl opacity-30">⚠️</div>
          <div className="text-sm font-bold text-white/50">Component crashed</div>
          <div className="text-xs text-white/25 text-center max-w-sm">
            {this.state.error?.message || 'Unknown error'}
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="btn-secondary text-xs mt-2"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
