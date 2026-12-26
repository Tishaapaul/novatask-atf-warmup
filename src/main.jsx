
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./style.css";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("NovaTask crashed:", error, info);
  }

  componentDidMount() {
    window.addEventListener("error", this.handleError);
    window.addEventListener("unhandledrejection", this.handleRejection);
  }

  componentWillUnmount() {
    window.removeEventListener("error", this.handleError);
    window.removeEventListener("unhandledrejection", this.handleRejection);
  }

  handleError = (event) => {
    this.setState({ error: event.message || "Unknown browser error" });
  };

  handleRejection = (event) => {
    this.setState({
      error: event.reason?.message || String(event.reason)
    });
  };

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, color: "#b91c1c", fontFamily: "Arial" }}>
          <h2>NovaTask encountered an error</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>
            {String(this.state.error)}
          </pre>
          <p>Please share this error message for troubleshooting.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

