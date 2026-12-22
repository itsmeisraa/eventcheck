import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || "Unexpected rendering error" };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("EventCheck ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF6EC] p-6 text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
          <div className="w-full max-w-md overflow-hidden rounded-[16px] border border-[#E8DFCB] bg-white text-center shadow-[0_8px_28px_rgba(15,27,68,0.05)] dark:border-[#232C4D] dark:bg-[#131A33]">
            <div className="flex h-2 w-full">
              <div className="flex-1 bg-[#14205B]" />
              <div className="w-20 bg-[#0A9B7E]" />
            </div>
            <div className="p-8">
              <h1 className="font-display text-xl font-bold">Something went wrong</h1>
              <p className="mt-2 text-sm text-[#535D7C] dark:text-[#98A3C7]">
                {this.state.message}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 rounded-xl bg-[#14205B] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0F1948] dark:bg-[#8FA2FF] dark:text-[#0B1020]"
              >
                Reload app
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
