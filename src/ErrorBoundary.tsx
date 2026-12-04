import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-amber-50 p-6 text-center">
          <div className="max-w-md rounded-3xl border-2 border-orange-300 bg-white p-8 shadow-md">
            <p className="text-3xl font-extrabold text-stone-900">
              Something went wrong
            </p>
            <p className="mt-3 text-xl font-semibold text-orange-700">
              कुछ गड़बड़ हुई है
            </p>
            <p className="mt-1 text-xl font-semibold text-stone-700">
              কিছু সমস্যা হয়েছে
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-2xl bg-green-600 px-8 py-4 text-2xl font-bold text-white shadow transition hover:bg-green-700"
            >
              Reload / रीलोड / রিলোড
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
