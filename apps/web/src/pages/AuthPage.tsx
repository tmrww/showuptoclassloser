import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import dogeImage from '@/assets/doge.webp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

type AuthMode = 'login' | 'signup';

interface AuthPageProps {
  initialMode: AuthMode;
}

const CROSSOVER_DURATION = 0.6;
const CROSSOVER_EASE: [number, number, number, number] = [0.45, 0, 0.55, 1];
const CARD_WIDTH_DESKTOP = 392;
const CARD_WIDTH_TABLET = 320;
const TAB_WIDTH = 210;
const CARD_BG_ACTIVE = '#e4e6e9';
const CARD_BG_INACTIVE = '#b8bcc4';

function useViewportLayout() {
  const getLayout = () => {
    if (typeof window === 'undefined') {
      return { slotOffset: 215, cardWidth: CARD_WIDTH_DESKTOP, stacked: false };
    }
    if (window.innerWidth >= 880) {
      return { slotOffset: 215, cardWidth: CARD_WIDTH_DESKTOP, stacked: false };
    }
    if (window.innerWidth >= 660) {
      return { slotOffset: 150, cardWidth: CARD_WIDTH_TABLET, stacked: false };
    }
    return { slotOffset: 0, cardWidth: Math.min(360, window.innerWidth - 32), stacked: true };
  };

  const [layout, setLayout] = useState(getLayout);

  useEffect(() => {
    const handleResize = () => setLayout(getLayout());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return layout;
}

function isPasswordValid(password: string): boolean {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

function ValidityDot({ status, label }: { status: 'empty' | 'invalid' | 'valid'; label: string }) {
  const colorClass =
    status === 'valid'
      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]'
      : status === 'invalid'
        ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
        : 'bg-neutral-400';

  return (
    <span
      role="status"
      aria-label={label}
      title={label}
      className={`inline-block size-2.5 shrink-0 rounded-full transition-colors duration-200 ${colorClass}`}
    />
  );
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [hasSwitched, setHasSwitched] = useState(false);
  const [dogeMirrored, setDogeMirrored] = useState(initialMode === 'signup');
  const [hoveredInactive, setHoveredInactive] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const switchingLockRef = useRef(false);
  const switchTimerRef = useRef<number | null>(null);
  const dogeMirroredRef = useRef(initialMode === 'signup');

  const { slotOffset, cardWidth, stacked } = useViewportLayout();

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const isLogin = mode === 'login';
  const initialIsLogin = initialMode === 'login';

  const setMirrored = (next: boolean) => {
    if (dogeMirroredRef.current === next) return;
    dogeMirroredRef.current = next;
    setDogeMirrored(next);
  };

  const switchMode = (target: AuthMode) => {
    if (target === mode || switchingLockRef.current) return;
    switchingLockRef.current = true;
    setHoveredInactive(false);
    setHasSwitched(true);
    setMode(target);

    if (stacked) {
      setMirrored(target === 'signup');
    }

    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
    }
    switchTimerRef.current = window.setTimeout(() => {
      switchingLockRef.current = false;
    }, CROSSOVER_DURATION * 1000);
  };

  // Diagonal "/" edge position (percentage across the tab bar)
  // Both labels stay centered inside their live panel width so hover previews
  // the slide in the exact same direction that clicking finishes.
  const splitPercent = isLogin ? (hoveredInactive ? 56 : 70) : hoveredInactive ? 44 : 30;
  const topSlash = splitPercent + 6;
  const bottomSlash = splitPercent - 6;
  const slashDuration = hoveredInactive ? 0.24 : 0.34;

  // Password validation states for signup mode
  const passwordValid = isPasswordValid(password);
  const passwordStatus: 'empty' | 'invalid' | 'valid' =
    password.length === 0 ? 'empty' : passwordValid ? 'valid' : 'invalid';
  const confirmStatus: 'empty' | 'invalid' | 'valid' =
    confirmPassword.length === 0
      ? 'empty'
      : confirmPassword === password && passwordValid
        ? 'valid'
        : 'invalid';

  const boxTargetX = stacked ? 0 : isLogin ? -slotOffset : slotOffset;
  const boxInitialX = stacked ? 0 : initialIsLogin ? -slotOffset : slotOffset;

  const dogeTargetX = stacked ? 0 : isLogin ? slotOffset : -slotOffset;
  const dogeInitialX = stacked
    ? 0
    : hasSwitched
      ? dogeTargetX
      : initialIsLogin
        ? slotOffset + 72
        : -(slotOffset + 72);

  // Align tab flush left in state 1 and flush right in state 2
  const tabTargetX = isLogin ? 0 : Math.max(0, cardWidth - TAB_WIDTH);

  const labelText = isLogin ? 'login text' : 'signup text';

  return (
    <main className="no-scrollbar relative flex h-svh w-full items-center justify-center overflow-hidden px-4">
      <div className="relative flex h-full w-full max-w-[960px] items-center justify-center">
        {/* Doge image (always behind the card during crossover; flips strictly while hidden behind the box at midpoint) */}
        {!stacked && (
          <motion.div
            initial={{ opacity: 0, x: dogeInitialX }}
            animate={{ opacity: 1, x: dogeTargetX }}
            transition={
              hasSwitched
                ? { duration: CROSSOVER_DURATION, ease: CROSSOVER_EASE }
                : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            }
            onUpdate={(latest) => {
              if (!hasSwitched) return;
              const currentX =
                typeof latest.x === 'number' ? latest.x : Number.parseFloat(String(latest.x));
              if (Number.isNaN(currentX)) return;

              // At x === 0, both the card and doge are centered and doge is completely obscured behind the card
              if (!isLogin && !dogeMirroredRef.current && currentX <= 0) {
                setMirrored(true);
              } else if (isLogin && dogeMirroredRef.current && currentX >= 0) {
                setMirrored(false);
              }
            }}
            onAnimationComplete={() => {
              if (hasSwitched) {
                setMirrored(!isLogin);
              }
            }}
            className="pointer-events-none absolute z-10 flex items-center justify-center select-none"
          >
            <img
              src={dogeImage}
              alt="Doge"
              style={{ transform: dogeMirrored ? 'scaleX(-1)' : 'scaleX(1)' }}
              className="h-auto w-[195px] object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)] lg:w-[240px]"
            />
          </motion.div>
        )}

        {/* Auth card + top diagonal tab (always on top; main box centered vertically with screen & doge) */}
        <motion.div
          initial={{ opacity: 0, y: 38, x: boxInitialX }}
          animate={{ opacity: 1, y: 0, x: boxTargetX }}
          transition={
            hasSwitched
              ? {
                  x: { duration: CROSSOVER_DURATION, ease: CROSSOVER_EASE },
                  opacity: { duration: 0.4 },
                  y: { duration: 0.4 },
                }
              : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
          }
          style={{ width: cardWidth }}
          className="relative z-20"
        >
          {/* Top diagonal "/" switcher tab attached seamlessly above the box */}
          <motion.div
            role="tablist"
            aria-label="Authentication mode"
            animate={{ x: tabTargetX }}
            transition={{ duration: CROSSOVER_DURATION, ease: CROSSOVER_EASE }}
            style={{ width: TAB_WIDTH }}
            className="absolute -top-[43px] left-0 h-11 overflow-hidden rounded-t-md shadow-[0_-6px_18px_rgba(0,0,0,0.1)] select-none"
          >
            {/* Login side (left of "/") */}
            <motion.button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => switchMode('login')}
              onMouseEnter={() => {
                if (!isLogin) setHoveredInactive(true);
              }}
              onMouseLeave={() => {
                if (!isLogin) setHoveredInactive(false);
              }}
              onFocus={() => {
                if (!isLogin) setHoveredInactive(true);
              }}
              onBlur={() => {
                if (!isLogin) setHoveredInactive(false);
              }}
              animate={{
                clipPath: `polygon(0% 0%, ${topSlash}% 0%, ${bottomSlash}% 100%, 0% 100%)`,
                backgroundColor: isLogin ? CARD_BG_ACTIVE : CARD_BG_INACTIVE,
              }}
              transition={{ duration: slashDuration, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute inset-0 text-sm font-semibold tracking-tight transition-colors focus-visible:outline-none ${
                isLogin ? 'cursor-default text-neutral-900' : 'cursor-pointer text-neutral-700'
              }`}
            >
              <motion.span
                initial={false}
                animate={{ width: `${splitPercent}%` }}
                transition={{ duration: slashDuration, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-full items-center justify-center whitespace-nowrap"
              >
                Log in
              </motion.span>
            </motion.button>

            {/* Sign up side (right of "/") */}
            <motion.button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => switchMode('signup')}
              onMouseEnter={() => {
                if (isLogin) setHoveredInactive(true);
              }}
              onMouseLeave={() => {
                if (isLogin) setHoveredInactive(false);
              }}
              onFocus={() => {
                if (isLogin) setHoveredInactive(true);
              }}
              onBlur={() => {
                if (isLogin) setHoveredInactive(false);
              }}
              animate={{
                clipPath: `polygon(${topSlash}% 0%, 100% 0%, 100% 100%, ${bottomSlash}% 100%)`,
                backgroundColor: !isLogin ? CARD_BG_ACTIVE : CARD_BG_INACTIVE,
              }}
              transition={{ duration: slashDuration, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute inset-0 flex justify-end text-sm font-semibold tracking-tight transition-colors focus-visible:outline-none ${
                !isLogin ? 'cursor-default text-neutral-900' : 'cursor-pointer text-neutral-700'
              }`}
            >
              <motion.span
                initial={false}
                animate={{ width: `${100 - splitPercent}%` }}
                transition={{ duration: slashDuration, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-full items-center justify-center whitespace-nowrap"
              >
                Sign up
              </motion.span>
            </motion.button>

            {/* Crisp diagonal "/" seam line */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <motion.line
                initial={false}
                animate={{ x1: topSlash, x2: bottomSlash }}
                transition={{ duration: slashDuration, ease: [0.22, 1, 0.36, 1] }}
                y1={0}
                y2={100}
                stroke="rgba(0,0,0,0.22)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </motion.div>

          {/* Main light-grey auth box */}
          <div
            className={`flex min-h-[430px] w-full flex-col justify-between rounded-md bg-brand-card px-7 py-7 shadow-[0_22px_50px_rgba(0,0,0,0.26)] transition-[border-radius] duration-300 ${
              isLogin ? 'rounded-tl-none' : 'rounded-tr-none'
            }`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate('/users/me');
              }}
              className="flex flex-col gap-3.5"
            >
              {/* Input 1 */}
              <div className="flex flex-col gap-1.5">
                <div className="relative h-4">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`field1-${mode}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="absolute inset-0 flex items-center"
                    >
                      <Label
                        htmlFor="auth-identifier"
                        className="text-xs font-medium text-neutral-700"
                      >
                        {labelText}
                      </Label>
                    </motion.div>
                  </AnimatePresence>
                </div>
                <Input
                  id="auth-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  className="h-9 rounded-md border-neutral-400/70 bg-white/85 px-3 text-sm text-neutral-900 shadow-xs focus-visible:border-neutral-600 focus-visible:ring-neutral-400/40"
                />
              </div>

              {/* Input 2 (Password + signup validity dot) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex h-4 items-center justify-between">
                  <div className="relative h-4 flex-1">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`field2-${mode}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="absolute inset-0 flex items-center"
                      >
                        <Label
                          htmlFor="auth-password"
                          className="text-xs font-medium text-neutral-700"
                        >
                          {labelText}
                        </Label>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <AnimatePresence initial={false}>
                    {!isLogin && (
                      <motion.div
                        key="password-dot"
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center"
                      >
                        <ValidityDot
                          status={passwordStatus}
                          label={
                            passwordStatus === 'empty'
                              ? 'Enter a password (8+ chars, letter & number)'
                              : passwordStatus === 'valid'
                                ? 'Password is valid'
                                : 'Password needs at least 8 characters, a letter, and a number'
                          }
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <Input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  className="h-9 rounded-md border-neutral-400/70 bg-white/85 px-3 text-sm text-neutral-900 shadow-xs focus-visible:border-neutral-600 focus-visible:ring-neutral-400/40"
                />
              </div>

              {/* Input 3 (Confirm password — State 2 only, reserved height so card stays balanced) */}
              <div className="min-h-[60px]">
                <AnimatePresence initial={false}>
                  {!isLogin && (
                    <motion.div
                      key="confirm-password-field"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24 }}
                      className="flex flex-col gap-1.5"
                    >
                      <div className="flex h-4 items-center justify-between">
                        <Label
                          htmlFor="auth-confirm-password"
                          className="text-xs font-medium text-neutral-700"
                        >
                          signup text
                        </Label>
                        <ValidityDot
                          status={confirmStatus}
                          label={
                            confirmStatus === 'empty'
                              ? 'Confirm your password'
                              : confirmStatus === 'valid'
                                ? 'Passwords match'
                                : 'Passwords do not match or password is invalid'
                          }
                        />
                      </div>
                      <Input
                        id="auth-confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        className="h-9 rounded-md border-neutral-400/70 bg-white/85 px-3 text-sm text-neutral-900 shadow-xs focus-visible:border-neutral-600 focus-visible:ring-neutral-400/40"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Button
                type="submit"
                className="mt-1 h-9 w-full cursor-pointer rounded-md bg-brand-sage text-sm font-semibold text-black shadow-sm transition-colors hover:bg-brand-sage-hover"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`submit-${mode}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    {isLogin ? 'Log in' : 'Sign up'}
                  </motion.span>
                </AnimatePresence>
              </Button>
            </form>

            {/* "or" divider + SSO circular placeholders */}
            <div className="mt-5 flex flex-col items-center gap-4">
              <div className="flex w-full items-center gap-3">
                <Separator className="flex-1 bg-neutral-400/60" />
                <span className="text-xs font-medium tracking-wide text-neutral-600 select-none">
                  or
                </span>
                <Separator className="flex-1 bg-neutral-400/60" />
              </div>

              <div className="flex items-center justify-center gap-5">
                {['SSO provider 1', 'SSO provider 2', 'SSO provider 3'].map((provider) => (
                  <Button
                    key={provider}
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={provider}
                    onClick={() => navigate('/users/me')}
                    className="size-10 cursor-pointer rounded-full border-neutral-400/70 bg-white/90 shadow-xs transition-transform hover:-translate-y-0.5 hover:bg-white"
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
