import { Component } from 'react'
import ErrorPage from './ErrorPage'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  handleReset = () => {
    this.setState({ hasError: false })
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/')
    }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorPage code={500} onBackHome={this.handleReset} />
    }

    return this.props.children
  }
}
