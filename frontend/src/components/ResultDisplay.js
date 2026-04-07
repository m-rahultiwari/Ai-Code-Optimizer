import { useState } from "react";
import Loader from "./Loader";

function ResultDisplay({
  loading,
  isProcessing,
  activeResult,
  history,
  selectedHistoryId,
  onSelectHistory,
  styles,
}) {
  const [copied, setCopied] = useState(false);

  const getScoreColor = (score) => {
    if (score >= 8) {
      return "#4ade80";
    }

    if (score >= 5) {
      return "#facc15";
    }

    return "#f87171";
  };

  const handleCopy = async () => {
    if (!activeResult?.optimizedCode) {
      return;
    }

    try {
      await navigator.clipboard.writeText(activeResult.optimizedCode);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch (error) {
      console.error("Failed to copy optimized code:", error.message);
    }
  };

  const statusText = loading
    ? "Submitting"
    : isProcessing
      ? "Processing"
      : activeResult
        ? "Completed"
        : "Awaiting";

  return (
    <div style={styles.panel}>
      <div style={styles.panelGlow} />
      <div style={styles.panelHeader}>
        <div>
          <p style={styles.panelLabel}>Output</p>
          <h2 style={styles.panelTitle}>Optimization Results</h2>
          <p style={styles.panelSubtext}>
            Review findings, compare past runs, and inspect the optimized
            version without leaving the workspace.
          </p>
        </div>
        <div style={styles.statusCard}>
          <span style={styles.statusLabel}>Status</span>
          <span style={styles.statusValue}>{statusText}</span>
        </div>
      </div>

      <div style={styles.outputLayout}>
        <aside style={styles.historyPanel}>
          <h3 style={styles.historyTitle}>History</h3>
          {history.length === 0 ? (
            <p style={styles.historyEmpty}>
              Completed optimizations will appear here.
            </p>
          ) : (
            history.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectHistory(item.id)}
                style={{
                  ...styles.historyButton,
                  ...(selectedHistoryId === item.id
                    ? styles.historyButtonActive
                    : {}),
                }}
              >
                <div style={styles.historyItemHeader}>
                  <p style={styles.historyItemTitle}>
                    Optimization #{history.length - index}
                  </p>
                  <span style={styles.historyProviderBadge}>
                    {item.data.provider || "Unknown"}
                  </span>
                </div>
                <p style={styles.historyItemMeta}>
                  Score: {item.data.performanceScore}
                </p>
                <p style={styles.historyItemMeta}>
                  {new Date(item.createdAt || Date.now()).toLocaleString()}
                </p>
              </button>
            ))
          )}
        </aside>

        {!activeResult ? (
          <div style={styles.emptyState}>
            {isProcessing ? (
              <Loader
                size="large"
                title="Analyzing your code"
                text="The worker is reviewing your input now. Results will show up here automatically when processing completes."
                styles={styles}
              />
            ) : (
              <>
                <h3 style={styles.emptyTitle}>No result yet</h3>
                <p style={styles.emptyText}>
                  Submit your code to see issues, suggestions, optimized output,
                  and a performance score.
                </p>
              </>
            )}
          </div>
        ) : (
          <div style={styles.resultsStack}>
            <div style={styles.resultCard}>
              <div style={styles.resultCardHeader}>
                <h3 style={styles.resultTitle}>Issues</h3>
              </div>
              <ul style={styles.list}>
                {activeResult.issues.map((issue, index) => (
                  <li key={`issue-${index}`}>{issue}</li>
                ))}
              </ul>
            </div>

            <div style={styles.resultCard}>
              <div style={styles.resultCardHeader}>
                <h3 style={styles.resultTitle}>Suggestions</h3>
              </div>
              <ul style={styles.list}>
                {activeResult.suggestions.map((suggestion, index) => (
                  <li key={`suggestion-${index}`}>{suggestion}</li>
                ))}
              </ul>
            </div>

            <div style={styles.resultCard}>
              <div style={styles.resultCardHeader}>
                <h3 style={styles.resultTitle}>Optimized Code</h3>
                <button
                  type="button"
                  onClick={handleCopy}
                  style={styles.secondaryButton}
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <pre style={styles.pre}>{activeResult.optimizedCode}</pre>
            </div>

            <div style={styles.resultCard}>
              <div style={styles.resultCardHeader}>
                <h3 style={styles.resultTitle}>Performance Score</h3>
              </div>
              <p
                style={{
                  ...styles.score,
                  color: getScoreColor(activeResult.performanceScore),
                }}
              >
                {activeResult.performanceScore}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ResultDisplay;
