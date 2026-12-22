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
        <div className="flex min-h-screen items-center justify-center bg-[#FBF5E9] p-6 text-[#141A45] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
          <div className="w-full max-w-md rounded-xl border border-[#E8DFCB] bg-[#FFFFFF] p-8 text-center shadow-sm dark:border-[#232C4D] dark:bg-[#131A33]">
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#5D6485] dark:text-[#98A3C7]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#1F2A7A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#182163] dark:bg-[#8FA2FF] dark:text-[#0B1020]"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
