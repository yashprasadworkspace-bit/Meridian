'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Delete, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { isValidFourDigitPin, savePasscode, verifyPasscode } from '@/src/lib/chat-lock';

export type PasscodeModalMode = 'setup' | 'verify-disable' | 'change';

interface PinDotsProps {
  length: number;
  shakeKey: number;
  hasError: boolean;
}

function PinDots({ length, shakeKey, hasError }: PinDotsProps) {
  return (
    <div
      key={shakeKey}
      className={`flex items-center justify-center gap-3.5 py-2 ${
        hasError ? 'mrdn-shake' : ''
      }`}
    >
      {[0, 1, 2, 3].map((idx) => {
        const filled = idx < length;
        return (
          <span
            key={idx}
            className={`h-3.5 w-3.5 rounded-full border transition-[transform,opacity] duration-150 ${
              hasError
                ? filled
                  ? 'scale-110 border-[#F23F43] bg-[#F23F43] shadow-[0_0_12px_rgba(242,63,67,0.45)]'
                  : 'border-[#F23F43]/55 bg-transparent'
                : filled
                  ? 'scale-110 border-[#161e2f] bg-[#161e2f] shadow-sm dark:border-[#F2F0EC] dark:bg-[#F2F0EC]'
                  : 'border-[#161e2f]/25 bg-black/[0.04] dark:border-white/25 dark:bg-white/[0.06]'
            }`}
          />
        );
      })}
    </div>
  );
}

interface KeypadProps {
  pin: string;
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

function NumericKeypad({ pin, onDigit, onBackspace, onClear }: KeypadProps) {
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  return (
    <div className="mx-auto grid w-full max-w-[240px] grid-cols-3 gap-2">
      {digits.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => onDigit(d)}
          disabled={pin.length >= 4}
          className="flex h-11 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.05] text-[16px] font-semibold tabular-nums text-[#161e2f] transition-[transform,background-color] duration-100 hover:bg-[#161e2f]/[0.10] active:scale-[0.94] disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#1B1E23]/85 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/55"
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        disabled={pin.length === 0}
        className="flex h-11 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-transparent text-[11.5px] font-semibold text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] active:scale-[0.94] disabled:opacity-35 dark:border-white/[0.08] dark:text-[#B6B0A4] dark:hover:bg-white/[0.06]"
      >
        Clear
      </button>
      <button
        type="button"
        onClick={() => onDigit('0')}
        disabled={pin.length >= 4}
        className="flex h-11 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.05] text-[16px] font-semibold tabular-nums text-[#161e2f] transition-[transform,background-color] duration-100 hover:bg-[#161e2f]/[0.10] active:scale-[0.94] disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#1B1E23]/85 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/55"
      >
        0
      </button>
      <button
        type="button"
        onClick={onBackspace}
        disabled={pin.length === 0}
        aria-label="Delete digit"
        className="flex h-11 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-transparent text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] active:scale-[0.94] disabled:opacity-35 dark:border-white/[0.08] dark:text-[#B6B0A4] dark:hover:bg-white/[0.06]"
      >
        <Delete className="h-4 w-4" />
      </button>
    </div>
  );
}

export interface PasscodeModalProps {
  mode: PasscodeModalMode;
  chatName?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PasscodeModal({
  mode,
  chatName,
  onSuccess,
  onCancel,
}: PasscodeModalProps) {
  const [step, setStep] = useState<'verify-current' | 'enter-new' | 'confirm-new'>(
    mode === 'setup' ? 'enter-new' : 'verify-current'
  );
  const [pin, setPin] = useState('');
  const [firstNewPin, setFirstNewPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const triggerError = useCallback((message: string) => {
    setErrorMsg(message);
    setShakeKey((k) => k + 1);
    setPin('');
  }, []);

  const handleSubmitStep = useCallback(
    (candidatePin: string) => {
      if (!isValidFourDigitPin(candidatePin)) return;

      if (step === 'verify-current') {
        if (!verifyPasscode(candidatePin)) {
          triggerError('Incorrect passcode');
          return;
        }
        if (mode === 'verify-disable') {
          onSuccess();
          return;
        }
        setErrorMsg(null);
        setPin('');
        setStep('enter-new');
        return;
      }

      if (step === 'enter-new') {
        setFirstNewPin(candidatePin);
        setErrorMsg(null);
        setPin('');
        setStep('confirm-new');
        return;
      }

      if (step === 'confirm-new') {
        if (candidatePin !== firstNewPin) {
          triggerError('Passcodes do not match');
          setFirstNewPin('');
          setStep('enter-new');
          return;
        }
        savePasscode(candidatePin);
        onSuccess();
      }
    },
    [firstNewPin, mode, onSuccess, step, triggerError]
  );

  const appendDigit = useCallback(
    (d: string) => {
      setErrorMsg(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = `${prev}${d}`;
        if (next.length === 4) {
          window.setTimeout(() => handleSubmitStep(next), 90);
        }
        return next;
      });
    },
    [handleSubmitStep]
  );

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (/^\d$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length === 4) {
        e.preventDefault();
        handleSubmitStep(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, handleSubmitStep, onCancel, pin]);

  const title =
    step === 'verify-current'
      ? mode === 'verify-disable'
        ? 'Unlock & Disable Lock Chat'
        : 'Enter Current Passcode'
      : step === 'enter-new'
        ? mode === 'change'
          ? 'New 4-Digit Passcode'
          : 'Set 4-Digit Passcode'
        : 'Confirm 4-Digit Passcode';

  const subtitle =
    step === 'verify-current'
      ? mode === 'verify-disable'
        ? `Enter your passcode to disable Lock Chat${chatName ? ` for ${chatName}` : ''}.`
        : 'Verify your current 4-digit PIN before setting a new one.'
      : step === 'enter-new'
        ? `Create a 4-digit PIN to protect ${chatName || 'your locked chats'}.`
        : 'Re-enter your 4-digit PIN to confirm.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#161e2f]/40 p-4 backdrop-blur-xl dark:bg-[#1B1E23]/80"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in w-full max-w-[348px] space-y-4 rounded-[30px] border border-white/85 bg-white/90 p-6 text-center shadow-[0_28px_80px_rgba(22,30,47,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_28px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(182,176,164,0.12)]"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#161e2f] dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#F2F0EC]">
            {step === 'confirm-new' ? (
              <ShieldCheck className="h-4 w-4 text-[#059669] dark:text-[#23A55A]" />
            ) : mode === 'change' ? (
              <KeyRound className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
            ) : (
              <Lock className="h-4 w-4 text-[#541a2e] dark:text-[#B6B0A4]" />
            )}
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#161e2f]/[0.08] bg-[#eae8e2] text-[#384358] transition-colors hover:bg-[#161e2f]/[0.12] hover:text-[#161e2f] dark:border-white/[0.08] dark:bg-[#1B1E23] dark:text-[#B6B0A4] dark:hover:bg-[#525E66] dark:hover:text-[#F2F0EC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="text-[17.5px] font-bold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]"
          >
            {title}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-[#384358] dark:text-[#B6B0A4]">
            {subtitle}
          </p>
        </div>

        <PinDots length={pin.length} shakeKey={shakeKey} hasError={Boolean(errorMsg)} />

        <div className="min-h-[18px]">
          {errorMsg ? (
            <p className="text-[12px] font-semibold text-[#b51a2b] dark:text-[#F23F43]">
              {errorMsg}
            </p>
          ) : (
            <p className="text-[11px] font-medium text-[#384358]/70 dark:text-[#B6B0A4]/65">
              Type or tap 4 digits
            </p>
          )}
        </div>

        <NumericKeypad
          pin={pin}
          onDigit={appendDigit}
          onBackspace={handleBackspace}
          onClear={() => {
            setErrorMsg(null);
            setPin('');
          }}
        />

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-full border border-[#161e2f]/[0.10] bg-transparent py-2 text-[12.5px] font-semibold text-[#384358] transition-colors hover:bg-[#161e2f]/[0.06] dark:border-white/[0.10] dark:text-[#B6B0A4] dark:hover:bg-white/[0.06] dark:hover:text-[#F2F0EC]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pin.length !== 4}
            onClick={() => handleSubmitStep(pin)}
            className="flex-1 rounded-full bg-[#161e2f] py-2 text-[12.5px] font-semibold text-white transition-opacity disabled:opacity-40 dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
          >
            {step === 'enter-new' ? 'Next' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface LockedChatOverlayProps {
  chatName: string;
  onUnlock: () => void;
}

export function LockedChatOverlay({ chatName, onUnlock }: LockedChatOverlayProps) {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const attemptUnlock = useCallback(
    (candidate: string) => {
      if (!isValidFourDigitPin(candidate)) {
        setErrorMsg('Enter 4 digits');
        setShakeKey((k) => k + 1);
        return;
      }
      if (!verifyPasscode(candidate)) {
        setErrorMsg('Incorrect passcode');
        setShakeKey((k) => k + 1);
        setPin('');
        return;
      }
      setErrorMsg(null);
      setPin('');
      onUnlock();
    },
    [onUnlock]
  );

  const appendDigit = (d: string) => {
    setErrorMsg(null);
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const next = `${prev}${d}`;
      if (next.length === 4) {
        window.setTimeout(() => attemptUnlock(next), 90);
      }
      return next;
    });
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-white/75 p-5 backdrop-blur-2xl dark:bg-[#1B1E23]/80">
      <div className="w-full max-w-[320px] space-y-4 rounded-[28px] border border-white/80 bg-white/90 p-6 text-center shadow-[0_24px_70px_rgba(22,30,47,0.18)] backdrop-blur-2xl dark:border-white/[0.10] dark:bg-[#2B343B]/95 dark:shadow-[0_24px_70px_rgba(0,0,0,0.7)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] text-[#541a2e] shadow-sm dark:border-white/[0.10] dark:bg-[#1B1E23] dark:text-[#B6B0A4]">
          <Lock className="h-5 w-5" />
        </div>

        <div>
          <h3
            style={{ fontFamily: 'var(--font-display)' }}
            className="text-[16.5px] font-bold tracking-tight text-[#161e2f] dark:text-[#F2F0EC]"
          >
            Locked Chat
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-[#384358] dark:text-[#B6B0A4]">
            Enter your 4-digit passcode to view messages in{' '}
            <span className="font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              {chatName}
            </span>
            .
          </p>
        </div>

        <PinDots length={pin.length} shakeKey={shakeKey} hasError={Boolean(errorMsg)} />

        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
            setErrorMsg(null);
            setPin(digitsOnly);
            if (digitsOnly.length === 4) {
              window.setTimeout(() => attemptUnlock(digitsOnly), 90);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && pin.length === 4) {
              e.preventDefault();
              attemptUnlock(pin);
            }
          }}
          placeholder="••••"
          aria-label="Enter 4-digit passcode"
          className="w-full rounded-xl border border-[#161e2f]/[0.10] bg-[#161e2f]/[0.05] px-3 py-2 text-center font-mono text-[15px] tracking-[0.45em] text-[#161e2f] outline-none placeholder:text-[#384358]/50 focus:border-[#541a2e]/50 dark:border-white/[0.10] dark:bg-[#1B1E23]/90 dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/45 dark:focus:border-[#B6B0A4]/55"
        />

        <div className="min-h-[16px]">
          {errorMsg && (
            <p className="text-[12px] font-semibold text-[#b51a2b] dark:text-[#F23F43]">
              {errorMsg}
            </p>
          )}
        </div>

        <NumericKeypad
          pin={pin}
          onDigit={appendDigit}
          onBackspace={() => {
            setErrorMsg(null);
            setPin((p) => p.slice(0, -1));
          }}
          onClear={() => {
            setErrorMsg(null);
            setPin('');
          }}
        />

        <button
          type="button"
          onClick={() => attemptUnlock(pin)}
          className="mrdn-light-sweep w-full rounded-full bg-[#161e2f] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#242f49] active:scale-[0.98] dark:bg-[#F2F0EC] dark:text-[#1B1E23] dark:hover:bg-white"
        >
          Unlock
        </button>
      </div>
    </div>
  );
}
