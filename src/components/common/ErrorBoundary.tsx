import { Component, type ReactNode } from 'react';
import { Notice } from './Notice';

interface Props { children: ReactNode; title?: string; compact?: boolean }
/** Contains a rendering failure to one region of the page. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return <Notice compact={this.props.compact} title={this.props.title ?? 'This section could not be displayed'} onRetry={() => this.setState({ failed: false })} />;
  }
}
