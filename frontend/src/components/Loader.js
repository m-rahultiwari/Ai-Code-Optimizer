function Loader({ size = "small", text = "", styles, title }) {
  const spinnerStyle =
    size === "large" ? styles.spinnerLarge : styles.spinner;

  if (size === "large") {
    return (
      <>
        <span style={spinnerStyle} />
        {title ? (
          <h3 style={{ ...styles.emptyTitle, marginTop: "18px" }}>{title}</h3>
        ) : null}
        {text ? <p style={styles.emptyText}>{text}</p> : null}
      </>
    );
  }

  return (
    <div style={styles.loadingRow}>
      <span style={spinnerStyle} />
      <span>{text}</span>
    </div>
  );
}

export default Loader;
