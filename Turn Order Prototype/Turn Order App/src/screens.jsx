/* TableTop — Home (with setup sheet: name → join → lobby) and End screens. */

const { useState: useS, useEffect: useE, useRef: useR } = React;

/* ----------------------------------------------------------------- HOME */
function HomeScreen(props) {
  const { sheetOpen, onOpenSheet, onCloseSheet, theme, onTheme } = props;
  return (
    <div className="screen home">
      <div className="topbar">
        <Wordmark />
        <ThemeToggle theme={theme} onToggle={onTheme} />
      </div>

      <div className="home-stage">
        <Kicker>Turn order, settled</Kicker>

        <div className="home-btn-wrap">
          <button className="turn-btn is-go" onClick={onOpenSheet} aria-label="Tap to start">
            <span className="turn-disc" />
            <span className="turn-ripples">
              <span className="wipe wipe-a" />
              <span className="wipe wipe-b" />
            </span>
            <svg className="turn-ring" viewBox="0 0 296 296">
              <circle className="turn-ring-track" cx="148" cy="148" r={132} />
            </svg>
            <span className="start-label">Tap to<br />start</span>
          </button>
        </div>

        <p className="home-lead">One tap to pass the turn.<br />No more “wait, who’s next.”</p>
      </div>

      <HomeSheet {...props} open={sheetOpen} onClose={onCloseSheet} />
    </div>);

}

/* ----------------------------------------------------- HOME SETUP SHEET */
function HomeSheet(props) {
  const { open, onClose, step, setStep, role } = props;
  const title = step === 'start' ? null :
  step === 'join' ? 'Join a table' :
  role === 'host' ? 'Hosting' : 'Joined';
  const back = step === 'join' ? () => setStep('start') :
  step === 'lobby' ? props.onLeave : null;
  const tall = step === 'lobby';

  // Animate the sheet's height between steps: measure the current step's
  // natural height and set it explicitly so CSS can transition it. The
  // lobby uses the CSS "tall" height (nearly full canvas, scrolls inside).
  const innerRef = useR(null);
  const [innerH, setInnerH] = useS(null);
  useE(() => {
    const el = innerRef.current;
    if (!el || tall) return;
    const measure = () => setInnerH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [step, tall]);
  const sheetStyle = !tall && innerH ? { height: innerH + 1 } : undefined; // +1 = top border

  return (
    <React.Fragment>
      <div className={'home-sheet' + (open ? ' open' : '') + (tall ? ' tall' : '')} style={sheetStyle}
      role="dialog" aria-modal="true" aria-label={title || 'Get started'} aria-hidden={!open}>
        <div className="home-sheet-inner" ref={innerRef}>
          <div className="order-grip" />
          <div className="sheet-head">
            <div className="sheet-head-left">
              {back && <BackBtn onClick={back} />}
              {title && <Kicker>{title}</Kicker>}
            </div>
            <button className="iconbtn" onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>

          <div className="sheet-step" key={step}>
            {step === 'start' && <StartPanel {...props} />}
            {step === 'join' && <JoinPanel onJoin={props.onJoin} />}
            {step === 'lobby' && <LobbyPanel {...props} />}
          </div>
        </div>
      </div>
      {open && <div className="sheet-scrim" onClick={onClose} />}
    </React.Fragment>);

}

/* ---------------------------------------------------------- START PANEL */
function StartPanel({ open, name, setName, onCreate, setStep }) {
  const input = useR(null);
  useE(() => {
    if (!open) return;
    const id = setTimeout(() => input.current?.focus(), 320);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <div className="start-panel">
      <div className="field">
        <label className="kicker" htmlFor="name-input">Your name</label>
        <input id="name-input" ref={input} className="uline" value={name} maxLength={18}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {if (e.key === 'Enter' && name.trim()) onCreate();}}
        placeholder="Name at the table" />
      </div>
      <button className="btn btn-primary" onClick={onCreate} disabled={!name.trim()}>
        Create a table
      </button>
      <button className="btn btn-ghost" onClick={() => setStep('join')}>Join a table</button>
      <div className="home-foot">No account needed</div>
    </div>);

}

/* ----------------------------------------------------------- JOIN PANEL */
function JoinPanel({ onJoin }) {
  const [code, setCode] = useS('');
  const [err, setErr] = useS(false);

  const press = (d) => {
    setErr(false);
    if (d === 'del') return setCode((c) => c.slice(0, -1));
    setCode((c) => c.length < 4 ? c + d : c);
  };
  const go = () => {
    if (code.length === 4) onJoin(code);else
    setErr(true);
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'go'];

  return (
    <div className="join-panel">
      <div className="code-cells">
        {[0, 1, 2, 3].map((i) =>
        <div key={i} className={'code-cell' + (code[i] ? ' filled' : '') + (i === code.length ? ' active' : '')}>
            {code[i] || ''}
          </div>
        )}
      </div>
      <div className="code-err" style={{ opacity: err ? 1 : 0 }}>Enter all four digits</div>

      <div className="keypad">
        {keys.map((k) => {
          if (k === 'del') return (
            <button key={k} className="key key-flat" onClick={() => press('del')} aria-label="Delete">
              <Icon name="back" size={22} />
            </button>);

          if (k === 'go') return (
            <button key={k} className="key" style={{ background: 'var(--accent)', color: '#fff' }} onClick={go} aria-label="Join">
              <Icon name="play" size={20} />
            </button>);

          return <button key={k} className="key" onClick={() => press(k)}>{k}</button>;
        })}
      </div>
    </div>);

}

/* ------------------------------------------------------- MINUTE STEPPER */
// − [n] +  where n is also a typeable field. The − / + buttons step
// within min–stepMax; typing (and arrow keys in the field) reaches up to
// max. Typing is free-form while focused; the value is clamped and
// committed on blur/Enter (Escape or junk input reverts).
function MinuteStepper({ value, min, max, stepMax = max, onChange }) {
  const [draft, setDraft] = useS(null);       // null = not editing
  const clamp = (n) => Math.max(min, Math.min(max, n));
  const commit = () => {
    const n = parseInt(draft, 10);
    if (!Number.isNaN(n)) onChange(clamp(n));
    setDraft(null);
  };
  return (
    <div className="stepper">
      <button className="step" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} aria-label="One minute less">
        <Icon name="minus" size={15} />
      </button>
      <input
        className="step-val step-input"
        type="text" inputMode="numeric" maxLength={2}
        aria-label={`Minutes per turn, ${min} to ${max}`}
        value={draft ?? String(value)}
        onFocus={(e) => {setDraft(String(value));e.target.select();}}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.target.blur();
          if (e.key === 'Escape') {setDraft(null);e.target.blur();}
          if (e.key === 'ArrowUp') {e.preventDefault();onChange(clamp(value + 1));setDraft(null);}
          if (e.key === 'ArrowDown') {e.preventDefault();onChange(clamp(value - 1));setDraft(null);}
        }} />
      <button className="step" disabled={value >= stepMax} onClick={() => onChange(Math.min(stepMax, value + 1))} aria-label="One minute more">
        <Icon name="plus" size={15} />
      </button>
    </div>);

}

/* ---------------------------------------------------------- LOBBY PANEL */
function LobbyPanel(props) {
  const { code, role, players, move, shuffle, reverse, remove, config, setConfig, onStart, gameName, setGameName } = props;
  const [copied, setCopied] = useS(false);
  const isHost = role === 'host';

  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);setTimeout(() => setCopied(false), 1400);
  };
  const set = (k, v) => setConfig((c) => ({ ...c, [k]: v }));

  // ---- drag to reorder (pointer events: mouse + touch) ----
  // drag = { from, over, dy }: the row picked up, the slot it would drop
  // into, and how far the pointer has travelled. Rows between from and
  // over slide one row-height to open a gap; the move commits on release.
  const listRef = useR(null);
  const dragRef = useR(null);              // { from, startY, rowH } — no re-render needed
  const [drag, setDrag] = useS(null);

  const dragStart = (e, i) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    setOpenId(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    const rowH = listRef.current.children[i].offsetHeight;
    dragRef.current = { from: i, startY: e.clientY, rowH };
    setDrag({ from: i, over: i, dy: 0 });
  };
  const dragMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    const over = Math.max(0, Math.min(players.length - 1, d.from + Math.round(dy / d.rowH)));
    d.over = over;
    setDrag({ from: d.from, over, dy });
  };
  const dragEnd = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    setDrag(null);
    if (d.over !== undefined && d.over !== d.from) move(d.from, d.over);
  };
  // where row i sits while dragging (for live renumbering)
  const displayIndex = (i) => {
    const { from, over } = drag;
    if (i === from) return over;
    if (from < over && i > from && i <= over) return i - 1;
    if (from > over && i >= over && i < from) return i + 1;
    return i;
  };
  // ---- swipe left to remove (host only; not the host's own row) ----
  // A horizontal swipe slides the row left to reveal a red Remove button
  // (snaps open past half its width). Swiping all the way across goes
  // straight to the confirmation. Vertical movement is left to the
  // browser so the sheet still scrolls.
  const REVEAL = 88, FULL = 170;
  const swipeRef = useR(null);
  const [swipe, setSwipe] = useS(null);       // { id, off } while finger is down
  const [openId, setOpenId] = useS(null);     // row left sitting open
  const [confirm, setConfirm] = useS(null);   // player awaiting confirmation
  const canRemove = (p) => isHost && !p.host && players.length > 2;

  const swipeDown = (e, p) => {
    if (!canRemove(p) || e.target.closest('.grip, .prow-remove')) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (openId && openId !== p.id) setOpenId(null);
    swipeRef.current = {
      id: p.id, x: e.clientX, y: e.clientY, pid: e.pointerId, el: e.currentTarget,
      base: openId === p.id ? -REVEAL : 0, mode: null, off: 0,
    };
  };
  const swipeMove = (e) => {
    const s = swipeRef.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.mode) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {swipeRef.current = null;return;} // vertical: let it scroll
      s.mode = 'x';
      try {s.el.setPointerCapture(s.pid);} catch (_) {}
    }
    s.off = Math.min(0, Math.max(-(FULL + 30), s.base + dx));
    setSwipe({ id: s.id, off: s.off });
  };
  const swipeUp = (p) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s) return;
    if (!s.mode) {if (openId === p.id) setOpenId(null);return;} // a tap closes an open row
    setSwipe(null);
    if (s.off <= -FULL) {setOpenId(p.id);setConfirm(p);} else
    setOpenId(s.off < -REVEAL / 2 ? p.id : null);
  };
  const offsetFor = (p) => swipe?.id === p.id ? swipe.off : openId === p.id ? -REVEAL : 0;

  const askRemove = (p) => {setOpenId(p.id);setConfirm(p);};
  const closeConfirm = () => {setConfirm(null);setOpenId(null);};
  const doRemove = () => {remove(confirm.id);closeConfirm();};

  const rowStyle = (i) => {
    if (!drag) return undefined;
    const rowH = dragRef.current?.rowH || 0;
    if (i === drag.from) return { transform: `translateY(${drag.dy}px)` };
    const shift = displayIndex(i) - i;
    return shift ? { transform: `translateY(${shift * rowH}px)` } : undefined;
  };

  return (
    <React.Fragment>
      <div className="lobby-body">
        <Kicker>Room code</Kicker>
        <div className="code-display">
          <div className="code-big">{code}</div>
          <button className="linkbtn code-copy" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} size={15} />
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>
        <div className="hairline" style={{ marginTop: 14 }} />

        {/* game name — host names it; guests see it read-only */}
        {isHost ?
        <div className="field game-field">
            <label className="kicker" htmlFor="game-input">Game</label>
            <input id="game-input" className="uline uline-sm" value={gameName} maxLength={32}
          onChange={(e) => setGameName(e.target.value)}
          placeholder="What are you playing?" />
          </div> :
        gameName.trim() &&
        <div className="field game-field">
            <Kicker>Game</Kicker>
            <div className="game-name-ro">{gameName}</div>
          </div>
        }

        {/* turn order */}
        <div className="section-head">
          <Kicker>Turn order</Kicker>
          {isHost && <span className="section-hint">drag to reorder · swipe to remove</span>}
        </div>

        {isHost &&
        <div className="pill-row">
            <button className="pill" onClick={shuffle}><Icon name="shuffle" size={15} />Shuffle</button>
            <button className="pill" onClick={reverse}><Icon name="reverse" size={15} />Reverse</button>
          </div>
        }

        <div ref={listRef} className={'plist' + (drag ? ' is-dragging' : '')}>
          {players.map((p, i) => {
            const off = offsetFor(p);
            return (
              <div key={p.id} className={'prow-wrap' + (drag?.from === i ? ' is-dragged' : '')} style={rowStyle(i)}>
                {canRemove(p) &&
                <button className={'prow-remove' + (swipe?.id === p.id ? ' is-swiping' : '')}
                tabIndex={off ? 0 : -1} aria-hidden={!off}
                style={{ width: Math.max(REVEAL, -off), transform: `translateX(${Math.max(0, REVEAL + off)}px)` }}
                onClick={() => askRemove(p)}>
                    <Icon name="trash" size={17} />Remove
                  </button>
                }
                <div className="prow"
                onPointerDown={(e) => swipeDown(e, p)}
                onPointerMove={swipeMove}
                onPointerUp={() => swipeUp(p)}
                onPointerCancel={() => swipeUp(p)}>
                  <span className="prow-idx">{pad2((drag ? displayIndex(i) : i) + 1)}</span>
                  <span className="prow-name">{p.name}</span>
                  {p.host && <span className="tag">host</span>}
                  {isHost &&
                  <button className="grip"
                  aria-label={`Reorder ${p.name}. Drag, or use arrow keys` + (canRemove(p) ? '; Delete to remove' : '')}
                  onPointerDown={(e) => dragStart(e, i)}
                  onPointerMove={dragMove}
                  onPointerUp={dragEnd}
                  onPointerCancel={dragEnd}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' && i > 0) {e.preventDefault();move(i, i - 1);}
                    if (e.key === 'ArrowDown' && i < players.length - 1) {e.preventDefault();move(i, i + 1);}
                    if ((e.key === 'Delete' || e.key === 'Backspace') && canRemove(p)) {e.preventDefault();askRemove(p);}
                  }}>
                      <Icon name="grip" size={18} />
                    </button>
                  }
                </div>
              </div>);

          })}
        </div>

        {isHost ?
        <React.Fragment>
            {/* settings */}
            <Kicker style={{ marginTop: 28, display: 'block' }}>Per-turn timer</Kicker>
            <div className="setting-row">
              <span className="setting-label">{config.timerOn ? `${Math.round(config.turnSecs / 60)} min each turn` : 'Off'}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {config.timerOn &&
              <MinuteStepper
                value={Math.round(config.turnSecs / 60)} min={1} stepMax={10} max={60}
                onChange={(m) => set('turnSecs', m * 60)} />
              }
                <button className={'switch' + (config.timerOn ? ' on' : '')} onClick={() => set('timerOn', !config.timerOn)} aria-label="Toggle timer" />
              </div>
            </div>

            <Kicker style={{ marginTop: 24, display: 'block', marginBottom: 12 }}>How it ends</Kicker>
            <div className="seg">
              {[['open', 'Open'], ['fixed', 'Rounds'], ['trigger', 'Trigger']].map(([v, l]) =>
            <button key={v} className={'seg-opt' + (config.endMode === v ? ' active' : '')} onClick={() => set('endMode', v)}>{l}</button>
            )}
            </div>
            {config.endMode === 'open' && <p className="seg-desc">Ends when the host calls it.</p>}
            {config.endMode === 'trigger' && <p className="seg-desc">Any player can fire the end-game trigger — the current round finishes first.</p>}
            {config.endMode === 'fixed' &&
          <div className="setting-row" style={{ marginTop: 6 }}>
                <span className="setting-label">Number of rounds</span>
                <div className="stepper">
                  <button className="step" onClick={() => set('fixedRounds', Math.max(1, config.fixedRounds - 1))}><Icon name="minus" size={15} /></button>
                  <span className="step-val">{config.fixedRounds}</span>
                  <button className="step" onClick={() => set('fixedRounds', Math.min(20, config.fixedRounds + 1))}><Icon name="plus" size={15} /></button>
                </div>
              </div>
          }
          </React.Fragment> :

        <p className="waiting">Waiting for the host to start…<br /><button className="linkbtn" style={{ color: 'var(--accent)' }} onClick={() => onStart(false)}>▶ Simulate host starting</button></p>
        }
      </div>

      {isHost &&
      <div className="lobby-actions">
          <button className="btn btn-ghost" onClick={() => onStart(true)}>Random start</button>
          <button className="btn btn-primary" onClick={() => onStart(false)}>Start game</button>
        </div>
      }

      {/* remove-player confirmation — covers the sheet */}
      {confirm &&
      <div className="confirm-scrim" onClick={closeConfirm}>
          <div className="confirm-card" role="alertdialog" aria-modal="true"
        aria-labelledby="confirm-title" aria-describedby="confirm-body"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {if (e.key === 'Escape') closeConfirm();}}>
            <h3 id="confirm-title" className="confirm-title">Remove {confirm.name}?</h3>
            <p id="confirm-body" className="confirm-body">
              They’ll be taken out of the turn order. They can rejoin with code {code}.
            </p>
            <div className="confirm-actions">
              <button className="btn btn-ghost" autoFocus onClick={closeConfirm}>Cancel</button>
              <button className="btn btn-danger" onClick={doRemove}>Remove</button>
            </div>
          </div>
        </div>
      }
    </React.Fragment>);

}

/* ------------------------------------------------------------------ END */
function EndScreen({ stats, onAgain, onHome, theme, onTheme }) {
  return (
    <div className="screen end-screen">
      <div className="topbar">
        <Wordmark />
        <ThemeToggle theme={theme} onToggle={onTheme} />
      </div>

      <div className="end-body">
      <div className="end-hero">
        <Kicker>Game over</Kicker>
        <h1 className="end-title">That’s a<br />wrap<b>.</b></h1>
      </div>

      <div className="stats">
        {stats.game &&
        <div className="stat-row"><span className="stat-label">Game</span><span className="stat-val stat-val-text" title={stats.game}>{stats.game}</span></div>
        }
        <div className="stat-row"><span className="stat-label">Duration</span><span className="stat-val">{fmtClock(stats.duration)}</span></div>
        <div className="stat-row"><span className="stat-label">Rounds played</span><span className="stat-val">{stats.rounds}</span></div>
        <div className="stat-row"><span className="stat-label">Players</span><span className="stat-val">{stats.players}</span></div>
        <div className="stat-row"><span className="stat-label">Turns taken</span><span className="stat-val">{stats.turns}</span></div>
      </div>

      <div className="end-actions">
        <button className="btn btn-primary" onClick={onAgain}>Play again</button>
        <button className="btn btn-ghost" onClick={onHome}>Back to home</button>
      </div>
      </div>
    </div>);

}

Object.assign(window, { HomeScreen, EndScreen });
