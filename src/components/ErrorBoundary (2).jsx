import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error && parsed.operationType) {
          friendly = `Permission or data error (${parsed.operationType} on ${parsed.path || 'record'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5EAF1] rounded-lg p-8">
            <div className="flex items-center gap-3 text-[#172B45] mb-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
              <h1 className="text-xl font-semibold">Unable to complete this view</h1>
            </div>
            <p className="text-sm text-[#687386] leading-relaxed mb-6 break-words">
              {friendly}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#172B45] rounded-md hover:bg-[#1e3a5f] transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Application
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = import.meta.env.BASE_URL || '/';
                }}
                className="px-4 py-2 text-sm font-medium text-[#172033] border border-[#E5EAF1] rounded-md hover:bg-[#F4F6FA] transition-colors whitespace-nowrap"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
