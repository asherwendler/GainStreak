// "Add to your phone" steps. Hidden by CSS when GainStreak is already open as an installed app.
export default function InstallHelp() {
  return (
    <section id="install" className="stack section-divider install-help">
      <h2>📱 Add to your phone</h2>
      <p className="muted small">Put GainStreak on your home screen so it opens like an app.</p>
      <details>
        <summary>iPhone</summary>
        <ol>
          <li>Open this site in Safari.</li>
          <li>Tap the Share button (the square with an arrow pointing up).</li>
          <li>Scroll down and tap &ldquo;Add to Home Screen&rdquo;, then &ldquo;Add&rdquo;.</li>
        </ol>
      </details>
      <details>
        <summary>Android</summary>
        <ol>
          <li>Open this site in Chrome.</li>
          <li>Tap the ⋮ menu at the top right.</li>
          <li>Tap &ldquo;Add to Home screen&rdquo; or &ldquo;Install app&rdquo;.</li>
        </ol>
      </details>
    </section>
  );
}
