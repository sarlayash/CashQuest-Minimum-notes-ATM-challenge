import { useEffect, useRef, useState } from 'react';
import { CreditCard, Printer, RotateCcw, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { DENOMINATION_STYLES, formatCurrency, solveMinimumNotes } from '../lib/atmLogic';
import { soundEngine } from '../lib/sound';
import type { NoteBreakdownItem } from '../types/game';

type AtmScreenState =
  | 'welcome'
  | 'pin'
  | 'menu'
  | 'withdraw'
  | 'fastcash'
  | 'balance'
  | 'statement'
  | 'processing'
  | 'dispensed'
  | 'receipt';

interface TxnRecord {
  id: string;
  time: string;
  amount: number;
  notes: number;
  balanceAfter: number;
  breakdown: NoteBreakdownItem[];
}

const DEMO_PIN = '1234';
const FAST_AMOUNTS = [500, 1000, 2000, 2753, 5000, 10000];

export function RealAtmSimulator() {
  const [screen, setScreen] = useState<AtmScreenState>('welcome');
  const [cardInserted, setCardInserted] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [balance, setBalance] = useState(50000);
  const [history, setHistory] = useState<TxnRecord[]>([]);
  const [lastTxn, setLastTxn] = useState<TxnRecord | null>(null);
  const [dispensedVisible, setDispensedVisible] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

  const dispenseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (dispenseTimerRef.current !== null) window.clearTimeout(dispenseTimerRef.current);
    };
  }, []);

  const toggleSound = () => {
    setMuted(soundEngine.toggleMute());
  };

  const handleInsertCard = () => {
    soundEngine.atmCardInsert();
    setCardInserted(true);
    setPinInput('');
    setPinError(null);
    setScreen('pin');
  };

  const handleEjectCard = () => {
    if (dispenseTimerRef.current !== null) window.clearTimeout(dispenseTimerRef.current);
    soundEngine.atmCardReturn();
    setCardInserted(false);
    setPinInput('');
    setPinError(null);
    setAmountInput('');
    setAmountError(null);
    setDispensedVisible(0);
    setScreen('welcome');
  };

  const startWithdrawal = (rawAmount: number) => {
    setAmountError(null);
    const solved = solveMinimumNotes(rawAmount);
    if (!solved.valid) {
      soundEngine.error();
      setAmountError(solved.error ?? 'Amount should be greater than 0');
      return;
    }
    if (rawAmount > balance) {
      soundEngine.error();
      setAmountError(`Insufficient demo balance (${formatCurrency(balance)} available).`);
      return;
    }

    setScreen('processing');
    soundEngine.atmProcessing();

    dispenseTimerRef.current = window.setTimeout(() => {
      const nextBalance = balance - rawAmount;
      const txn: TxnRecord = {
        id: `TXN${String(Date.now()).slice(-6)}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        amount: rawAmount,
        notes: solved.totalNotes,
        balanceAfter: nextBalance,
        breakdown: solved.breakdown,
      };
      setBalance(nextBalance);
      setLastTxn(txn);
      setHistory((prev) => [txn, ...prev].slice(0, 5));
      setDispensedVisible(0);
      setScreen('dispensed');
      soundEngine.atmCashDispense(Math.min(solved.totalNotes, 12));

      // Reveal dispensed note stacks sequentially to sync with mechanical flutter sound
      const totalGroups = solved.breakdown.length;
      for (let i = 1; i <= totalGroups; i += 1) {
        window.setTimeout(() => {
          setDispensedVisible(i);
        }, 200 + i * 240);
      }
    }, 1150);
  };

  const handleDigit = (digit: number) => {
    soundEngine.atmBeep(digit);
    if (screen === 'pin') {
      if (pinInput.length < 4) {
        setPinInput((p) => p + String(digit));
        setPinError(null);
      }
    } else if (screen === 'withdraw') {
      if (amountInput.length < 6) {
        setAmountInput((a) => a + String(digit));
        setAmountError(null);
      }
    }
  };

  const handleClear = () => {
    soundEngine.clear();
    if (screen === 'pin') {
      setPinInput('');
      setPinError(null);
    } else if (screen === 'withdraw') {
      setAmountInput('');
      setAmountError(null);
    }
  };

  const handleEnter = () => {
    soundEngine.atmBeep();
    if (screen === 'pin') {
      if (pinInput === DEMO_PIN) {
        soundEngine.optimal();
        setPinError(null);
        setScreen('menu');
      } else {
        soundEngine.error();
        setPinError('Incorrect PIN. Use Demo PIN: 1234');
        setPinInput('');
      }
    } else if (screen === 'withdraw') {
      const parsed = Number(amountInput);
      startWithdrawal(parsed);
    }
  };

  const handleTakeReceipt = () => {
    soundEngine.atmReceiptPrint();
    setScreen('receipt');
  };

  const resetBalance = () => {
    soundEngine.optimal();
    setBalance(50000);
    setHistory([]);
    setLastTxn(null);
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Safe virtual demo · Real dispensing audio · Demo PIN: <span className="font-mono text-white">1234</span>
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Interactive Real ATM Simulator
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-interactive text-xs text-slate-200 min-h-[38px] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {muted ? 'Audio Muted' : 'Audio Ready'}
          </button>
          <button
            type="button"
            onClick={resetBalance}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-interactive text-xs text-slate-300 min-h-[38px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ₹50k
          </button>
        </div>
      </div>

      {/* Realistic ATM Kiosk Body */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Bezel + Screen */}
        <div className="lg:col-span-7 rounded-3xl border-2 border-slate-700/80 bg-gradient-to-b from-slate-900 via-[#0d1722] to-[#081018] p-4 sm:p-6 shadow-2xl space-y-5">
          {/* Top kiosk brand strip */}
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-2 border-b border-white/[0.08]">
            <span className="text-emerald-300 font-semibold">CASHQUEST SMART ATM · #CQ-001</span>
            <span>{cardInserted ? '● CARD IN SLOT' : '○ NO CARD'}</span>
          </div>

          {/* Glowing CRT / Touch Display */}
          <div className="min-h-[270px] rounded-2xl border-2 border-emerald-400/35 bg-gradient-to-br from-[#041f1c] via-[#06282a] to-[#051a24] p-5 flex flex-col justify-between gap-4 shadow-inner">
            {screen === 'welcome' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
                <p className="font-mono text-xs text-emerald-300 tracking-widest uppercase">
                  Welcome to CashQuest Bank
                </p>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-white">
                  Insert your demo card to begin
                </p>
                <p className="text-xs text-slate-300 max-w-sm">
                  Remember to inspect the card slot and cover the keypad when typing your PIN.
                </p>
                <button
                  type="button"
                  onClick={handleInsertCard}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-400 text-slate-950 font-semibold text-sm hover:bg-emerald-300 transition-colors cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  Insert Demo Card
                </button>
              </div>
            )}

            {screen === 'pin' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
                <p className="font-mono text-xs text-teal-300 uppercase tracking-widest">
                  PIN Verification
                </p>
                <p className="font-display text-xl font-semibold text-white">
                  Enter 4-digit PIN (Demo: <span className="font-mono text-emerald-300">1234</span>)
                </p>
                <div className="flex items-center gap-3 py-1">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-2xl ${
                        idx < pinInput.length
                          ? 'border-emerald-400 bg-emerald-500/20 text-white'
                          : 'border-white/20 bg-slate-950/60 text-slate-500'
                      }`}
                    >
                      {idx < pinInput.length ? '●' : ''}
                    </div>
                  ))}
                </div>
                {pinError && <p className="text-xs text-rose-300 font-medium">{pinError}</p>}
                <p className="text-[11px] text-slate-400">
                  Use the physical keypad on the right and press ENTER.
                </p>
              </div>
            )}

            {screen === 'menu' && (
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-300">SELECT TRANSACTION</span>
                  <span className="text-slate-300">Bal: {formatCurrency(balance)}</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 my-auto">
                  {(
                    [
                      { label: 'Cash Withdrawal', action: () => { soundEngine.atmBeep(); setAmountInput(''); setAmountError(null); setScreen('withdraw'); } },
                      { label: 'Fast Cash', action: () => { soundEngine.atmBeep(); setAmountError(null); setScreen('fastcash'); } },
                      { label: 'Balance Inquiry', action: () => { soundEngine.atmBeep(); setScreen('balance'); } },
                      { label: 'Mini Statement', action: () => { soundEngine.atmBeep(); setScreen('statement'); } },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={opt.action}
                      className="py-3.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/40 text-white font-semibold text-sm text-left transition-colors cursor-pointer"
                    >
                      {opt.label} →
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleEjectCard}
                  className="text-xs text-rose-300 hover:text-rose-200 font-mono text-left cursor-pointer"
                >
                  ← Cancel &amp; Return Card
                </button>
              </div>
            )}

            {screen === 'withdraw' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                <p className="font-mono text-xs text-teal-300 uppercase">Custom Cash Withdrawal</p>
                <p className="font-mono text-4xl font-semibold text-white tabular-nums tracking-wider min-h-[44px]">
                  ₹ {amountInput || '0'}
                </p>
                <p className="text-xs text-slate-300">
                  Demo Balance: <span className="font-mono text-emerald-300">{formatCurrency(balance)}</span> · Supports ₹1–₹10,00,000
                </p>
                {amountError && <p className="text-xs text-rose-300 font-medium">{amountError}</p>}
                <p className="text-[11px] text-slate-400">
                  Tap digits on keypad → press ENTER to dispense minimum notes.
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="text-xs text-slate-300 underline cursor-pointer mt-1"
                >
                  Back to Menu
                </button>
              </div>
            )}

            {screen === 'fastcash' && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-emerald-300">FAST CASH</span>
                  <span className="text-slate-300">Bal: {formatCurrency(balance)}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FAST_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => startWithdrawal(amt)}
                      className="py-3 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/35 border border-emerald-400/40 font-mono text-sm font-semibold text-white cursor-pointer"
                    >
                      ₹ {amt.toLocaleString()}
                    </button>
                  ))}
                </div>
                {amountError && <p className="text-xs text-rose-300">{amountError}</p>}
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="text-xs text-slate-300 underline text-left cursor-pointer"
                >
                  ← Back to Menu
                </button>
              </div>
            )}

            {screen === 'balance' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                <p className="font-mono text-xs text-teal-300 uppercase">Available Virtual Balance</p>
                <p className="font-mono text-4xl font-semibold text-emerald-300 tabular-nums">
                  {formatCurrency(balance)}
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="mt-2 px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Back to Menu
                </button>
              </div>
            )}

            {screen === 'statement' && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <p className="font-mono text-xs text-emerald-300 uppercase">Mini Statement (Recent 5)</p>
                {history.length === 0 ? (
                  <p className="text-xs text-slate-300 my-auto text-center">
                    No withdrawals yet in this session.
                  </p>
                ) : (
                  <div className="space-y-1.5 font-mono text-xs">
                    {history.map((h) => (
                      <div key={h.id} className="flex justify-between py-1.5 border-b border-white/10">
                        <span className="text-slate-300">{h.time} · {h.id}</span>
                        <span className="text-emerald-300">-{formatCurrency(h.amount)} ({h.notes} notes)</span>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setScreen('menu')}
                  className="text-xs text-slate-300 underline text-left cursor-pointer"
                >
                  ← Back to Menu
                </button>
              </div>
            )}

            {screen === 'processing' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-10 h-10 rounded-full border-4 border-emerald-400/25 border-t-emerald-400 animate-spin" />
                <p className="font-display text-xl font-semibold text-white">
                  Calculating minimum notes…
                </p>
                <p className="font-mono text-xs text-emerald-300">
                  Counting cassette bills inside vault
                </p>
              </div>
            )}

            {screen === 'dispensed' && lastTxn && (
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="text-center space-y-1">
                  <p className="font-mono text-xs text-emerald-300 uppercase">
                    Cash Ready in Tray Below ▼
                  </p>
                  <p className="font-display text-2xl font-semibold text-white">
                    {formatCurrency(lastTxn.amount)} ({lastTxn.notes} notes)
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleTakeReceipt}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Collect Cash &amp; Print Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('menu')}
                    className="px-4 py-2 rounded-xl glass-interactive text-xs text-white cursor-pointer"
                  >
                    Another Transaction
                  </button>
                </div>
              </div>
            )}

            {screen === 'receipt' && lastTxn && (
              <div className="flex-1 flex flex-col items-center justify-between gap-3 text-center">
                <p className="font-mono text-xs text-emerald-300 uppercase">
                  Thermal Receipt Printed · Take Your Card
                </p>
                <div className="w-full max-w-xs rounded-xl bg-slate-100 text-slate-900 p-3.5 font-mono text-[11px] text-left space-y-1 shadow-lg">
                  <p className="font-bold text-center border-b border-dashed border-slate-400 pb-1">
                    CASHQUEST BANK ATM RECEIPT
                  </p>
                  <p>TXN: {lastTxn.id} · {lastTxn.time}</p>
                  <p>AMOUNT: {formatCurrency(lastTxn.amount)} ({lastTxn.notes} notes)</p>
                  <p className="border-t border-dashed border-slate-400 pt-1">
                    {lastTxn.breakdown.map((b) => `${b.denomination}×${b.count}`).join(', ')}
                  </p>
                  <p className="font-bold pt-1">AVAIL BAL: {formatCurrency(lastTxn.balanceAfter)}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 rounded-lg glass-interactive text-xs text-white cursor-pointer"
                  >
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={handleEjectCard}
                    className="px-4 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Finish &amp; Eject Card
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Animated Cash Dispenser Tray */}
          <div className="rounded-2xl bg-slate-950/95 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>CASH DISPENSER TRAY</span>
              <span className={screen === 'dispensed' ? 'text-emerald-300 font-semibold' : ''}>
                {screen === 'dispensed' ? 'SHUTTER OPEN' : 'LOCKED'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-black border border-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  screen === 'dispensed' ? 'w-full bg-emerald-400' : 'w-0 bg-emerald-500'
                }`}
              />
            </div>

            {lastTxn && (screen === 'dispensed' || screen === 'receipt') ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {lastTxn.breakdown.map((item, idx) => {
                  const style = DENOMINATION_STYLES[item.denomination];
                  const shown = screen === 'receipt' || idx < dispensedVisible;
                  return (
                    <div
                      key={item.denomination}
                      className={`rounded-xl px-3.5 py-2 border bg-gradient-to-br ${style.surfaceClass} ${style.borderClass} font-mono text-xs transition-all duration-300 ${
                        shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                      }`}
                    >
                      <span className={`font-bold ${style.accentText}`}>₹{item.denomination}</span>{' '}
                      <span className="text-white">× {item.count}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 font-mono">
                Dispensed banknotes appear here with mechanical fluttering audio.
              </p>
            )}
          </div>
        </div>

        {/* Right Side: Card Slot + Physical Keypad */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card Slot Control */}
          <div className="rounded-3xl border border-white/10 bg-slate-950/75 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-slate-300">CARD READER SLOT</span>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  cardInserted ? 'bg-sky-400' : 'bg-emerald-400 animate-pulse'
                }`}
              />
            </div>
            <button
              type="button"
              onClick={cardInserted ? handleEjectCard : handleInsertCard}
              className={`w-full py-3.5 px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                cardInserted
                  ? 'bg-rose-950/40 border-rose-400/40 text-rose-200 hover:bg-rose-950/60'
                  : 'bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              {cardInserted ? 'Eject Demo Card' : 'Insert Demo Card'}
            </button>
          </div>

          {/* Physical Numeric Keypad */}
          <div className="rounded-3xl border border-white/10 bg-slate-950/85 p-5 space-y-3">
            <p className="font-mono text-[11px] text-slate-400">ENCRYPTED PIN PAD (DEMO)</p>
            <div className="grid grid-cols-4 gap-2.5">
              {[1, 2, 3].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 font-mono text-lg font-semibold text-white cursor-pointer active:scale-95 transition-transform"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={handleEjectCard}
                className="h-12 rounded-xl bg-rose-600 hover:bg-rose-500 font-mono text-[11px] font-bold text-white cursor-pointer"
              >
                CANCEL
              </button>

              {[4, 5, 6].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 font-mono text-lg font-semibold text-white cursor-pointer active:scale-95 transition-transform"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                className="h-12 rounded-xl bg-amber-500 hover:bg-amber-400 font-mono text-[11px] font-bold text-slate-950 cursor-pointer"
              >
                CLEAR
              </button>

              {[7, 8, 9].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 font-mono text-lg font-semibold text-white cursor-pointer active:scale-95 transition-transform"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={handleEnter}
                className="row-span-2 min-h-[106px] rounded-xl bg-emerald-500 hover:bg-emerald-400 font-mono text-xs font-bold text-slate-950 cursor-pointer"
              >
                ENTER
              </button>

              <button
                type="button"
                onClick={() => soundEngine.atmBeep()}
                className="h-12 rounded-xl bg-slate-800/60 border border-white/5 text-slate-500 font-mono text-sm cursor-default"
              >
                •
              </button>
              <button
                type="button"
                onClick={() => handleDigit(0)}
                className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 font-mono text-lg font-semibold text-white cursor-pointer active:scale-95 transition-transform"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => soundEngine.atmBeep()}
                className="h-12 rounded-xl bg-slate-800/60 border border-white/5 text-slate-500 font-mono text-sm cursor-default"
              >
                00
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
