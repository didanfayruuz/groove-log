import { Component, type ErrorInfo, type ReactNode } from "react";
import GenericErrorState from "./GenericErrorState";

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

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI ErrorBoundary:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-page">
          <GenericErrorState
            title="Unexpected application error"
            message="An unexpected error occurred while rendering this page. Please try again."
            onRetry={this.handleReset}
          />
        </div>
      );
    }
    return this.props.children;
  }
}