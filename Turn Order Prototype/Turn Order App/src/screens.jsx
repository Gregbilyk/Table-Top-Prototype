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
  const hasName = !!name.trim();
  return (
    <div className="start-panel">
      <div className="field">
        <Kicker>Your name</Kicker>
        <TypedField label="Your name" value={name} placeholder="Name at the table" focusOn={open} />
      </div>
      {open && <LetterKeyboard value={name} onChange={setName} maxLength={24} onEnter={() => hasName && onCreate()} />}
      <div className="panel-actions">
        <button className="btn btn-primary" onClick={onCreate} disabled={!hasName}>Create a table</button>
        <button className="btn btn-ghost" onClick={() => setStep('join')} disabled={!hasName}>Join a table</button>
      </div>
      <div className="home-foot">{hasName ? 'No account needed' : 'Add your name to create or join a table'}</div>
    </div>);

}

/* ----------------------------------------------------------- JOIN PANEL */
// Any four digits join the demo table. 0000 shows the "not found" state.
function JoinPanel({ onJoin }) {
  const [code, setCode] = useS('');
  const [err, setErr] = useS('');
  const change = (v) => {setErr('');setCode(v);};
  const go = () => {
    if (code.length < 4) return;
    if (code === '0000') return setErr('Room not found');
    onJoin(code);
  };

  return (
    <div className="join-panel">
      <Kicker>Room code</Kicker>
      <div className="code-cells" role="img" aria-label={`Room code, ${code.split('').join(' ') || 'empty'}`}>
        {[0, 1, 2, 3].map((i) =>
        <div key={i} className={'code-cell' + (code[i] ? ' filled' : '') + (i === code.length ? ' active' : '')}>
            {code[i] || ''}
          </div>
        )}
      </div>
      <div className="code-err" role="status">{err}</div>
      <DigitPad value={code} onChange={change} maxLength={4} onEnter={go} />
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={go} disabled={code.length < 4}>Join table</button>
    </div>);

}

/* ------------------------------------------------------- MINUTE STEPPER */
// − [n] +  The buttons step within min–stepMax; tapping the number opens the
// digit keys at the bottom of the sheet, which reach the lobby's full range.
function MinuteStepper({ value, min, stepMax, onChange, editing, draft, onEdit }) {
  return (
    <div className="stepper">
      <button className="step" disabled={editing || value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label="One minute less">
        <Icon name="minus" size={15} />
      </button>
      <button className={'step-val step-edit' + (editing ? ' editing' : '') + (editing && !draft ? ' empty' : '')}
      onClick={onEdit} aria-label={`${value} minutes per turn. Type a number`}>
        {editing ? draft || '–' : value}
      </button>
      <button className="step" disabled={editing || value >= stepMax} onClick={() => onChange(Math.min(stepMax, value + 1))} aria-label="One minute more">
        <Icon name="plus" size={15} />
      </button>
    </div>);

}

/* ---------------------------------------------------------- LOBBY PANEL */
function LobbyPanel(props) {
  const { code, role, players, move, shuffle, reverse, remove, config, setConfig, onStart, gameName, setGameName, ask } = props;
  const [copied, setCopied] = useS(false);
  const isHost = role === 'host';

  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);setTimeout(() => setCopied(false), 1400);
  };
  const set = (k, v) => setConfig((c) => ({ ...c, [k]: v }));

  // ---- in-sheet keys: take the place of the start buttons while editing ----
  const [editing, setEditing] = useS(null);   // null | 'game' | 'minutes'
  const [minDraft, setMinDraft] = useS('');
  const bodyRef = useR(null);
  const timerRef = useR(null);
  const gameRef = useR(null);
  const doneGame = () => {setGameName(gameName.trim());setEditing(null);};
  const doneMinutes = () => {
    const n = parseInt(minDraft, 10);
    if (!Number.isNaN(n)) set('turnSecs', Math.max(1, Math.min(60, n)) * 60); // blank keeps the old value
    setEditing(null);
  };
  const editGame = () => {
    if (editing === 'minutes') doneMinutes();
    setEditing('game');
  };
  const editMinutes = () => {
    if (editing === 'game') doneGame();
    setMinDraft('');setEditing('minutes');
    bodyRef.current?.focus({ preventScroll: true }); // off the button, so Enter means Done
  };
  // the keys cover the bottom of the sheet: keep the edited row in view
  useE(() => {
    const el = bodyRef.current;
    if (!editing || !el) return;
    const row = editing === 'game' ? gameRef.current : timerRef.current;
    const top = row.offsetTop - el.offsetTop - Math.max(0, Math.min(150, el.clientHeight - 90));
    el.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [editing]);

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
    if (s.off <= -FULL) askRemove(p);else
    setOpenId(s.off < -REVEAL / 2 ? p.id : null);
  };
  const offsetFor = (p) => swipe?.id === p.id ? swipe.off : openId === p.id ? -REVEAL : 0;

  const askRemove = (p) => {
    setOpenId(p.id);
    ask({
      title: `Remove ${p.name}?`,
      body: `They’ll be taken out of the turn order. They can rejoin with code ${code}.`,
      action: 'Remove',
      onConfirm: () => {remove(p.id);setOpenId(null);},
      onCancel: () => setOpenId(null)
    });
  };

  const rowStyle = (i) => {
    if (!drag) return undefined;
    const rowH = dragRef.current?.rowH || 0;
    if (i === drag.from) return { transform: `translateY(${drag.dy}px)` };
    const shift = displayIndex(i) - i;
    return shift ? { transform: `translateY(${shift * rowH}px)` } : undefined;
  };

  return (
    <React.Fragment>
      <div className="lobby-body" ref={bodyRef} tabIndex={-1}>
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
        <div className="field game-field" ref={gameRef}>
            <Kicker>Game</Kicker>
            {editing === 'game' ?
          <TypedField label="Game" value={gameName} placeholder="What are you playing?" size="md" focusOn /> :
          <button className={'game-edit' + (gameName ? '' : ' empty')} onClick={editGame}
          aria-label={gameName ? `Game: ${gameName}. Edit` : 'Name the game'}>
                {gameName || 'What are you playing?'}
              </button>
          }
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
            <div className="setting-row" ref={timerRef}>
              <span className="setting-label">{config.timerOn ? `${Math.round(config.turnSecs / 60)} min each turn` : 'Off'}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {config.timerOn &&
              <MinuteStepper
                value={Math.round(config.turnSecs / 60)} min={1} stepMax={10}
                editing={editing === 'minutes'} draft={minDraft} onEdit={editMinutes}
                onChange={(m) => set('turnSecs', m * 60)} />
              }
                <button className={'switch' + (config.timerOn ? ' on' : '')} role="switch" aria-checked={config.timerOn}
                onClick={() => {if (editing === 'minutes') setEditing(null);set('timerOn', !config.timerOn);}} aria-label="Per-turn timer" />
              </div>
            </div>

            <Kicker style={{ marginTop: 24, display: 'block', marginBottom: 12 }}>How it ends</Kicker>
            <div className="seg">
              {[['open', 'Open'], ['fixed', 'Rounds'], ['trigger', 'Trigger']].map(([v, l]) =>
            <button key={v} className={'seg-opt' + (config.endMode === v ? ' active' : '')} onClick={() => set('endMode', v)}>{l}</button>
            )}
            </div>
            {config.endMode === 'open' && <p className="seg-desc">Ends when the host calls it.</p>}
            {config.endMode === 'trigger' && <p className="seg-desc">Any player can fire the end-game trigger. The current round finishes first.</p>}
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

      {isHost && editing === 'game' &&
      <div className="lobby-keys">
          <LetterKeyboard value={gameName} onChange={setGameName} maxLength={32} numbers onEnter={doneGame} />
          <button className="btn btn-primary" onClick={doneGame}>Done</button>
        </div>
      }
      {isHost && editing === 'minutes' &&
      <div className="lobby-keys">
          <div className="keys-hint">Minutes per turn · 1 to 60</div>
          <DigitPad value={minDraft} onChange={setMinDraft} maxLength={2} onEnter={doneMinutes} />
          <button className="btn btn-primary" onClick={doneMinutes}>Done</button>
        </div>
      }
      {isHost && !editing &&
      <div className="lobby-actions">
          <button className="btn btn-ghost" onClick={() => onStart(true)}>Random start</button>
          <button className="btn btn-primary" onClick={() => onStart(false)}>Start game</button>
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
        <h1 className="end-title">That’s a{' '}<br />wrap<b>.</b></h1>
        {stats.trigger && <p className="end-note">{stats.trigger.by} called the last round (round {stats.trigger.round}).</p>}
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
