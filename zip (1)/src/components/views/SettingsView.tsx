interface SettingsViewProps {
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  onClearHistory: () => void;
}

export function SettingsView({ theme, onSetTheme, onClearHistory }: SettingsViewProps) {
  return (
    <section id="settingsView">
      <div className="page-header">
        <div>
          <h2>Settings</h2>
          <p>Appearance, offline installation, and mathematical input reference</p>
        </div>
      </div>

      <div className="panel">
        <h3>Appearance</h3>
        <div className="setting-row">
          <div>
            <strong>Color Theme</strong>
            <p className="fb-note" style={{ margin: '2px 0 0' }}>
              Switch between Light Mode and Dark Mode across all workspaces.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className={`btn sm${theme === 'light' ? '' : ' alt'}`}
              onClick={() => onSetTheme('light')}
            >
              Light Mode
            </button>
            <button
              type="button"
              className={`btn sm${theme === 'dark' ? '' : ' alt'}`}
              onClick={() => onSetTheme('dark')}
            >
              Dark Mode
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <strong>Saved History</strong>
            <p className="fb-note" style={{ margin: '2px 0 0' }}>
              Remove locally stored problem history from this browser.
            </p>
          </div>
          <button type="button" className="btn alt sm" onClick={onClearHistory}>
            Clear History
          </button>
        </div>
      </div>

      <div className="ab">
        <div className="card">
          <h3>How to Install as Phone / Desktop App</h3>
          <ul>
            <li>
              <b>Android (Chrome):</b> Open this site once online (or via localhost), tap{' '}
              <b>Install App</b> or browser menu → <b>Add to Home screen</b>.
            </li>
            <li>
              <b>iPhone / iPad (Safari):</b> Tap Share → <b>Add to Home Screen</b>.
            </li>
            <li>
              <b>Windows / Mac (Chrome / Edge):</b> Click the install icon in the address bar.
            </li>
            <li>Once installed, all 17 solvers, formula sheets, and local OCR work offline.</li>
          </ul>
        </div>
        <div className="card">
          <h3>Typing Tips for Expressions</h3>
          <ul>
            <li>
              Powers: <code>x^2</code> or <code>x**2</code>
            </li>
            <li>
              Multiply: <code>3*x*y</code> (<code>3xy</code> also works)
            </li>
            <li>
              Functions: <code>sin(x)</code>, <code>cos(y)</code>, <code>exp(x)</code>,{' '}
              <code>log(x)</code>, <code>sqrt(x)</code>
            </li>
            <li>
              Polar / Angles: type <code>theta</code>, <code>phi</code>, <code>pi/3</code>
            </li>
            <li>
              Matrices: enter one row per line, values separated by spaces or commas (fractions
              like <code>1/2</code> supported).
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
