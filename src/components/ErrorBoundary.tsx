import { Component, type ReactNode } from 'react'

/** Without this, an error while drawing the screen would leave it blank. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  render() {
    if (!this.state.hasFailed) return this.props.children
    return (
      <main className="crash" role="alert">
        <h1>Something went wrong</h1>
        <p>Your words are safe on this device.</p>
        {/* A plain button: whatever failed may have been Ionic's. */}
        <button type="button" onClick={() => location.replace('/')}>
          Restart Latvio
        </button>
      </main>
    )
  }
}
