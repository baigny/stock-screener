"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { name: string; children: ReactNode };

export default class FeatureErrorBoundary extends Component<
  Props,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Send a browser error event for the application's logging integration.
    window.dispatchEvent(
      new CustomEvent("screener:feature-error", {
        detail: { feature: this.props.name, error, stack: info.componentStack },
      }),
    );
  }

  render() {
    const { failed } = this.state;
    const { children, name } = this.props;
    if (!failed) return children;
    return (
      <div role="alert" className="rounded border border-negative-dark p-3">
        <p>{name} could not load.</p>
        <button
          type="button"
          className="text-brand-700 underline"
          onClick={() => this.setState({ failed: false })}
        >
          Try again
        </button>
      </div>
    );
  }
}
