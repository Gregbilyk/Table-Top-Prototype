/* TableTop — shared UI kit + helpers. Exports to window for cross-file use. */

// ---- tiny inline icon set (Lucide-style, 1.75 stroke, currentColor) ----
function Icon({ name, size = 18, style }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round',
    strokeLinejoin: 'round', style };
  const paths = {
    sun: <g><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></g>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
    back: <path d="M15 18l-6-6 6-6" />,
    up: <path d="M12 19V5M5 12l7-7 7 7" />,
    down: <path d="M12 5v14M19 12l-7 7-7-7" />,
    shuffle: <g><path d="M16 3h5v5M4 20l17-17M21 16v5h-5M15 15l6 6M4 4l5 5" /></g>,
    reverse: <g><path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></g>,
    chevUp: <path d="M18 15l-6-6-6 6" />,
    chevDown: <path d="M6 9l6 6 6-6" />,
    copy: <g><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></g>,
    check: <path d="M20 6L9 17l-5-5" />,
    timer: <g><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></g>,
    flag: <g><path d="M4 22V4M4 4s1-1 4-1 4 2 7 2 4-1 4-1v11s-1 1-4 1-4-2-7-2-4 1-4 1" /></g>,
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
    trash: <g><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></g>,
    grip: <g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" /></g>,
    backspace: <path d="M21 5H8.5L3 12l5.5 7H21a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9.5l-5 5M12 9.5l5 5" />,
    minus: <path d="M5 12h14" />,
    play: <path d="M6 4l14 8-14 8V4z" fill="currentColor" stroke="none" />,
  };
  return <svg {...p}>{paths[name]}</svg>;
}

// ---- helpers ----
const pad2 = (n) => String(n).padStart(2, '0');
function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${pad2(m)}:${pad2(s)}`;
}
function initials(name) {
  return name.trim().split(/\s+/).map((w) => w[0] ?? '').join('').toUpperCase().slice(0, 2);
}

// ---- small components ----
function Kicker({ children, style }) {
  return <div className="kicker" style={style}>{children}</div>;
}

function ThemeToggle({ theme, onToggle }) {
  return (
    <button className="iconbtn" onClick={onToggle} aria-label="Toggle theme" title="Toggle theme">
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

function BackBtn({ onClick }) {
  return (
    <button className="iconbtn" onClick={onClick} aria-label="Back">
      <Icon name="back" />
    </button>
  );
}

function Wordmark() {
  return <div className="wordmark">tabletop<span className="dot">.</span></div>;
}

// index row: array of labels, currentIndex highlighted, done before it dimmed
function IndexRow({ count, current }) {
  return (
    <div className="indexrow">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={'idx' + (i === current ? ' is-current' : i < current ? ' is-done' : '')}
        >
          {pad2(i + 1)}
        </span>
      ))}
    </div>
  );
}

function StatusBar() {
  return <div className="statusbar"><div className="notch" /></div>;
}

// ---- in-sheet keyboards ----
// The on-screen keys stand in for the phone's system keyboard. On a computer
// the real keyboard works too: usePhysicalKeys passes key presses along
// (onKey returns true when it used the key).
function usePhysicalKeys(onKey, active = true) {
  const latest = React.useRef(onKey);
  latest.current = onKey;
  React.useEffect(() => {
    if (!active) return;
    const h = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      if (el.closest?.('input, textarea, select, .confirm-card')) return;
      if (el.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; // let buttons work
      if (latest.current(e.key)) e.preventDefault();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active]);
}

// one bare key; keeps focus on the field so physical typing carries on
function PadKey({ label, children, flex = 1, onPress, disabled, className = '' }) {
  return (
    <button type="button" className={'padkey ' + className} style={{ flex }} aria-label={label}
      disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onPress}>
      {children}
    </button>
  );
}

// the typed value with a blinking caret, in the name field's style
function TypedField({ id, label, value, placeholder, size = 'lg', focusOn }) {
  const el = React.useRef(null);
  React.useEffect(() => {
    if (!focusOn) return;
    const t = setTimeout(() => el.current?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(t);
  }, [focusOn]);
  return (
    <div id={id} ref={el} tabIndex={0} role="textbox" aria-label={`${label}: ${value || 'empty'}`}
      className={'typed typed-' + size}>
      {value && <span className="typed-val">{value}</span>}
      <span className="typed-caret" />
      {!value && <span className="typed-ph">{placeholder}</span>}
    </div>
  );
}

// letters with automatic capitals; `numbers` adds 1-0 and a colon (game titles)
function LetterKeyboard({ value, onChange, maxLength, numbers, onEnter }) {
  const [shift, setShift] = React.useState(null);          // null = automatic
  const auto = value.length === 0 || /[\s-]$/.test(value);
  const upper = shift ?? auto;

  const type = (ch) => {
    if (value.length >= maxLength) return;
    if (ch === ' ' && (!value || value.endsWith(' '))) return; // no leading or double spaces
    onChange(value + ch); setShift(null);
  };
  const del = () => { onChange(value.slice(0, -1)); setShift(null); };

  usePhysicalKeys((k) => {
    if (k === 'Backspace') { del(); return true; }
    if (k === 'Enter') { onEnter?.(); return true; }
    if (k === "'") { type('’'); return true; }
    if (k === ' ' || k === '-' || k === '’' || (k.length === 1 && /\p{L}/u.test(k)) || (numbers && /^[0-9:]$/.test(k))) {
      type(upper ? k.toUpperCase() : k); return true;
    }
    return false;
  });

  const letters = (row) => row.split('').map((c) => {
    const ch = upper ? c.toUpperCase() : c;
    return <PadKey key={c} label={ch} onPress={() => type(ch)}>{ch}</PadKey>;
  });

  return (
    <div className="letters">
      {numbers && <div className="letters-row">{'1234567890'.split('').map((d) =>
        <PadKey key={d} label={d} onPress={() => type(d)}>{d}</PadKey>)}</div>}
      <div className="letters-row">{letters('qwertyuiop')}</div>
      <div className="letters-row letters-inset">{letters('asdfghjkl')}</div>
      <div className="letters-row">
        <PadKey label={upper ? 'Shift, on' : 'Shift'} flex={1.5} onPress={() => setShift(!upper)}
          className={upper ? '' : 'is-dim'}>
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"
            strokeLinejoin="round" fill={upper ? 'currentColor' : 'none'}>
            <path d="M12 4l8 8h-4.5v7h-7v-7H4l8-8z" />
          </svg>
        </PadKey>
        {letters('zxcvbnm')}
        <PadKey label="Delete" flex={1.5} onPress={del} className={value ? '' : 'is-dim'}><Icon name="backspace" size={22} /></PadKey>
      </div>
      <div className="letters-row">
        <PadKey label="Hyphen" flex={1.5} onPress={() => type('-')}>-</PadKey>
        <PadKey label="Apostrophe" flex={1.5} onPress={() => type('’')}>’</PadKey>
        {numbers && <PadKey label="Colon" flex={1.5} onPress={() => type(':')}>:</PadKey>}
        <PadKey label="Space" flex={7} onPress={() => type(' ')}><span className="kicker">space</span></PadKey>
      </div>
    </div>
  );
}

// 1-9, 0, delete: shared by the room code and the timer's minutes
function DigitPad({ value, onChange, maxLength, onEnter }) {
  const add = (d) => { if (value.length < maxLength) onChange(value + d); };
  const del = () => onChange(value.slice(0, -1));
  usePhysicalKeys((k) => {
    if (/^[0-9]$/.test(k)) { add(k); return true; }
    if (k === 'Backspace') { del(); return true; }
    if (k === 'Enter') { onEnter?.(); return true; }
    return false;
  });
  return (
    <div className="digits">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) =>
        <PadKey key={d} label={d} onPress={() => add(d)}>{d}</PadKey>)}
      <span />
      <PadKey label="0" onPress={() => add('0')}>0</PadKey>
      <PadKey label="Delete" onPress={del} disabled={!value}><Icon name="backspace" size={24} /></PadKey>
    </div>
  );
}

// ---- confirmation dialog (covers the whole phone screen) ----
function ConfirmDialog({ title, body, action, onConfirm, onCancel }) {
  return (
    <div className="confirm-scrim" onClick={onCancel}>
      <div className="confirm-card" role="alertdialog" aria-modal="true"
        aria-labelledby="confirm-title" aria-describedby="confirm-body"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
        <h3 id="confirm-title" className="confirm-title">{title}</h3>
        <p id="confirm-body" className="confirm-body">{body}</p>
        <div className="confirm-actions">
          <button className="btn btn-ghost" autoFocus onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>{action}</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  usePhysicalKeys, TypedField, LetterKeyboard, DigitPad, ConfirmDialog,
  Icon, pad2, fmtClock, initials,
  Kicker, ThemeToggle, BackBtn, Wordmark, IndexRow, StatusBar,
});
