import { useEffect, useState } from "react";
import CodeInput from "./components/CodeInput";
import ResultDisplay from "./components/ResultDisplay";

const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || "http://localhost:5000").replace(/\/$/, "");
const buildApiUrl = (path) => `${API_BASE_URL}${path}`;

function App() {
  const [code, setCode] = useState("");
  const [jobId, setJobId] = useState("");
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [isButtonHovered, setIsButtonHovered] = useState(false);

  const styles = {
    page: {
      minHeight: "100vh",
      background:
        "radial-gradient(circle at top left, rgba(255, 173, 96, 0.22), transparent 24%), radial-gradient(circle at top right, rgba(94, 196, 184, 0.18), transparent 22%), linear-gradient(160deg, #0d1b2a 0%, #12263a 48%, #0a1724 100%)",
      color: "#f5efe2",
      padding: "48px 20px 72px",
      fontFamily:
        '"Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif',
    },
    container: {
      width: "100%",
      maxWidth: "1320px",
      margin: "0 auto",
    },
    hero: {
      textAlign: "center",
      marginBottom: "32px",
    },
    eyebrow: {
      margin: "0 0 12px",
      fontSize: "12px",
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: "#9fb4c8",
    },
    title: {
      margin: 0,
      fontSize: "clamp(2.9rem, 6vw, 4.5rem)",
      lineHeight: 0.95,
      fontWeight: 800,
      letterSpacing: "-0.04em",
      color: "#fff8ef",
    },
    description: {
      maxWidth: "640px",
      margin: "18px auto 0",
      fontSize: "1.08rem",
      lineHeight: 1.8,
      color: "rgba(245, 239, 226, 0.8)",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "1.02fr 1.12fr",
      gap: "26px",
      alignItems: "stretch",
    },
    outputLayout: {
      display: "grid",
      gridTemplateColumns: "250px 1fr",
      gap: "22px",
      alignItems: "start",
      minHeight: "420px",
    },
    panel: {
      background: "linear-gradient(180deg, rgba(13, 31, 46, 0.88), rgba(8, 20, 32, 0.86))",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      borderRadius: "30px",
      padding: "30px",
      boxShadow: "0 30px 70px rgba(2, 8, 15, 0.38)",
      backdropFilter: "blur(16px)",
      minHeight: "100%",
      position: "relative",
      overflow: "hidden",
    },
    panelGlow: {
      position: "absolute",
      inset: "0 auto auto 0",
      width: "180px",
      height: "180px",
      background:
        "radial-gradient(circle, rgba(255, 179, 92, 0.12), transparent 70%)",
      pointerEvents: "none",
    },
    panelHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: "16px",
      marginBottom: "20px",
      position: "relative",
      zIndex: 1,
    },
    panelLabel: {
      margin: "0 0 6px",
      fontSize: "12px",
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: "#f8c27a",
    },
    panelTitle: {
      margin: 0,
      fontSize: "1.4rem",
      color: "#fff1dc",
    },
    panelSubtext: {
      margin: "8px 0 0",
      color: "rgba(245, 239, 226, 0.66)",
      fontSize: "0.92rem",
      lineHeight: 1.6,
    },
    editorShell: {
      width: "100%",
      borderRadius: "22px",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      background: "#07111c",
      overflow: "hidden",
      boxSizing: "border-box",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
      position: "relative",
      zIndex: 1,
    },
    button: {
      border: 0,
      borderRadius: "16px",
      padding: "14px 24px",
      background: loading
        ? "#4b5563"
        : isButtonHovered
          ? "linear-gradient(135deg, #ff9f66 0%, #ff6b57 100%)"
          : "linear-gradient(135deg, #ffb35c 0%, #ff7b54 100%)",
      color: loading ? "#e5e7eb" : "#102030",
      fontSize: "1rem",
      fontWeight: 700,
      cursor: loading ? "not-allowed" : "pointer",
      transition: "transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease",
      boxShadow: loading ? "none" : "0 12px 28px rgba(255, 123, 84, 0.32)",
    },
    helperRow: {
      marginTop: "14px",
      color: "rgba(245, 239, 226, 0.58)",
      fontSize: "0.92rem",
      lineHeight: 1.6,
      position: "relative",
      zIndex: 1,
    },
    statusCard: {
      display: "inline-flex",
      flexDirection: "column",
      gap: "4px",
      padding: "10px 14px",
      borderRadius: "16px",
      background: "rgba(255, 255, 255, 0.07)",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      minWidth: "120px",
    },
    statusLabel: {
      fontSize: "11px",
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color: "rgba(245, 239, 226, 0.62)",
    },
    statusValue: {
      fontSize: "1rem",
      fontWeight: 600,
      color: "#fff1dc",
    },
    loadingRow: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      marginTop: "14px",
      color: "#fff1dc",
    },
    spinner: {
      width: "18px",
      height: "18px",
      borderRadius: "999px",
      border: "2px solid rgba(255, 255, 255, 0.18)",
      borderTopColor: "#ffb35c",
      animation: "spin 0.8s linear infinite",
      flexShrink: 0,
    },
    spinnerLarge: {
      width: "28px",
      height: "28px",
      borderRadius: "999px",
      border: "3px solid rgba(255, 255, 255, 0.14)",
      borderTopColor: "#ffb35c",
      animation: "spin 0.8s linear infinite",
      flexShrink: 0,
    },
    emptyState: {
      minHeight: "360px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      textAlign: "center",
      borderRadius: "18px",
      border: "1px dashed rgba(255, 255, 255, 0.16)",
      background: "rgba(255, 255, 255, 0.03)",
      padding: "24px",
    },
    emptyTitle: {
      margin: 0,
      fontSize: "1.2rem",
      color: "#fff1dc",
    },
    emptyText: {
      margin: "10px 0 0",
      maxWidth: "380px",
      color: "rgba(245, 239, 226, 0.72)",
      lineHeight: 1.7,
    },
    resultsStack: {
      display: "grid",
      gap: "16px",
    },
    historyPanel: {
      display: "grid",
      gap: "10px",
      alignContent: "start",
      maxHeight: "100%",
    },
    historyTitle: {
      margin: "0 0 12px",
      fontSize: "0.95rem",
      color: "#fff1dc",
    },
    historyEmpty: {
      margin: 0,
      color: "rgba(245, 239, 226, 0.64)",
      lineHeight: 1.6,
      fontSize: "0.92rem",
    },
    historyButton: {
      width: "100%",
      textAlign: "left",
      borderRadius: "18px",
      border: "1px solid rgba(255, 255, 255, 0.08)",
      background: "rgba(255, 255, 255, 0.06)",
      color: "#f5efe2",
      padding: "16px",
      cursor: "pointer",
      transition: "background 160ms ease, border-color 160ms ease, transform 160ms ease",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.03)",
    },
    historyButtonActive: {
      border: "1px solid rgba(255, 179, 92, 0.42)",
      background: "rgba(255, 179, 92, 0.1)",
      transform: "translateY(-1px)",
    },
    historyItemTitle: {
      margin: 0,
      fontSize: "0.95rem",
      fontWeight: 600,
      color: "#fff1dc",
    },
    historyItemHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "10px",
    },
    historyProviderBadge: {
      flexShrink: 0,
      padding: "4px 8px",
      borderRadius: "999px",
      background: "rgba(255, 179, 92, 0.14)",
      border: "1px solid rgba(255, 179, 92, 0.24)",
      color: "#ffd3a2",
      fontSize: "0.72rem",
      fontWeight: 700,
      letterSpacing: "0.02em",
    },
    historyItemMeta: {
      margin: "6px 0 0",
      fontSize: "0.8rem",
      color: "rgba(245, 239, 226, 0.62)",
    },
    resultCard: {
      borderRadius: "18px",
      background: "rgba(255, 255, 255, 0.06)",
      border: "1px solid rgba(255, 255, 255, 0.08)",
      padding: "18px",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.03)",
    },
    resultCardHeader: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      marginBottom: "12px",
    },
    resultTitle: {
      margin: 0,
      fontSize: "1rem",
      color: "#fff1dc",
    },
    secondaryButton: {
      border: "1px solid rgba(255, 255, 255, 0.12)",
      borderRadius: "12px",
      padding: "8px 12px",
      background: "rgba(255, 255, 255, 0.06)",
      color: "#f5efe2",
      fontSize: "0.84rem",
      fontWeight: 600,
      cursor: "pointer",
    },
    list: {
      margin: 0,
      paddingLeft: "18px",
      color: "rgba(245, 239, 226, 0.78)",
      lineHeight: 1.7,
    },
    pre: {
      margin: 0,
      padding: "16px",
      borderRadius: "14px",
      background: "#07111c",
      overflowX: "auto",
      color: "#eef4ff",
      fontSize: "13px",
      lineHeight: 1.7,
      fontFamily: '"Consolas", "Courier New", monospace',
      whiteSpace: "pre-wrap",
    },
    score: {
      fontSize: "2rem",
      fontWeight: 700,
      margin: 0,
    },
    keyframes: `
      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    `,
  };

  const activeResult =
    history.find((item) => item.id === selectedHistoryId)?.data || result;
  const isOptimizeDisabled = loading || !code.trim();

  const handleOptimize = async () => {
    setLoading(true);
    setIsProcessing(false);
    setResult(null);
    setJobId("");

    try {
      const response = await fetch(buildApiUrl("/optimize"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || "Failed to optimize code");
      }

      if (payload.source === "cache") {
        const cachedData = payload.data;

        setResult(cachedData);
        setHistory((currentHistory) => {
          const historyId = `cache-${Date.now()}`;
          const nextItem = {
            id: historyId,
            data: cachedData,
            createdAt: cachedData.createdAt,
          };

          return [nextItem, ...currentHistory];
        });
        setSelectedHistoryId(null);
        setIsProcessing(false);
        setJobId("");
        return;
      }

      const nextJobId = payload?.data?.jobId || "";
      setJobId(nextJobId);
      setIsProcessing(Boolean(nextJobId));
    } catch (error) {
      console.error("Optimize request failed:", error.message);
      setJobId("");
      setIsProcessing(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) {
      return undefined;
    }

    const intervalId = setInterval(async () => {
      try {
        const response = await fetch(buildApiUrl(`/result/${jobId}`));
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch result");
        }

        if (data.status === "completed") {
          setResult(data.data);
          setHistory((currentHistory) => {
            const nextItem = {
              id: jobId,
              data: data.data,
              createdAt: data.data.createdAt,
            };
            const filtered = currentHistory.filter((item) => item.id !== jobId);

            return [nextItem, ...filtered];
          });
          setSelectedHistoryId(jobId);
          setIsProcessing(false);
          clearInterval(intervalId);
        }
      } catch (error) {
        console.error("Polling failed:", error.message);
        setIsProcessing(false);
        clearInterval(intervalId);
      }
    }, 2000);

    return () => {
      clearInterval(intervalId);
    };
  }, [jobId]);

  return (
    <main style={styles.page}>
      <style>{styles.keyframes}</style>
      <div style={styles.container}>
        <section style={styles.hero}>
          <p style={styles.eyebrow}>Fast Backend Review</p>
          <h1 style={styles.title}>AI API Optimizer</h1>
          <p style={styles.description}>
            Paste your backend code and get a quick, easy-to-read optimization
            report with issues, suggestions, and improved code.
          </p>
        </section>

        <section style={styles.grid}>
          <CodeInput
            code={code}
            loading={loading}
            isProcessing={isProcessing}
            isOptimizeDisabled={isOptimizeDisabled}
            isButtonHovered={isButtonHovered}
            onCodeChange={setCode}
            onOptimize={handleOptimize}
            onButtonHover={() => setIsButtonHovered(true)}
            onButtonLeave={() => setIsButtonHovered(false)}
            styles={styles}
          />

          <ResultDisplay
            loading={loading}
            isProcessing={isProcessing}
            activeResult={activeResult}
            history={history}
            selectedHistoryId={selectedHistoryId}
            onSelectHistory={(id) => {
              setSelectedHistoryId(id);
              setResult(history.find((item) => item.id === id)?.data || null);
            }}
            styles={styles}
          />
        </section>
      </div>
    </main>
  );
}

export default App;


