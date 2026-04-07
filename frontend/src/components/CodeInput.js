import Editor from "@monaco-editor/react";
import Loader from "./Loader";

function CodeInput({
  code,
  loading,
  isProcessing,
  isOptimizeDisabled,
  isButtonHovered,
  onCodeChange,
  onOptimize,
  onButtonHover,
  onButtonLeave,
  styles,
}) {
  return (
    <div style={styles.panel}>
      <div style={styles.panelGlow} />
      <div style={styles.panelHeader}>
        <div>
          <p style={styles.panelLabel}>Input</p>
          <h2 style={styles.panelTitle}>Paste Your Code</h2>
          <p style={styles.panelSubtext}>
            Drop in a code snippet and run an optimization review in one click.
          </p>
        </div>
        <button
          type="button"
          onClick={onOptimize}
          disabled={isOptimizeDisabled}
          onMouseEnter={onButtonHover}
          onMouseLeave={onButtonLeave}
          style={{
            ...styles.button,
            background: isOptimizeDisabled
              ? "#4b5563"
              : isButtonHovered
                ? "linear-gradient(135deg, #ff9f66 0%, #ff6b57 100%)"
                : "linear-gradient(135deg, #ffb35c 0%, #ff7b54 100%)",
            boxShadow: isOptimizeDisabled
              ? "none"
              : "0 12px 28px rgba(255, 123, 84, 0.32)",
          }}
        >
          {loading ? "Submitting..." : "Optimize"}
        </button>
      </div>

      <div style={styles.editorShell}>
        <Editor
          height="430px"
          defaultLanguage="javascript"
          value={code}
          onChange={(value) => onCodeChange(value || "")}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 22,
            padding: { top: 16 },
            roundedSelection: true,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
          }}
        />
      </div>

      <div style={styles.helperRow}>
        Best for application routes, service logic, database queries and
        performance-sensitive backend code.
      </div>

      {(loading || isProcessing) ? (
        <Loader
          styles={styles}
          text={
            loading
              ? "Sending your code for optimization..."
              : "Optimization in progress..."
          }
        />
      ) : null}
    </div>
  );
}

export default CodeInput;
