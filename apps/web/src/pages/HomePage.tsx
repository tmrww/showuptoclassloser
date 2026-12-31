import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import catLaughImage from '@/assets/cat_laugh.webp';
import shockedCatImage from '@/assets/shocked_cat.webp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const SCROLL_THRESHOLD = 12345;

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest('button, a, input, textarea, select, [role="button"], [role="link"]') !== null
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const codeWrapperRef = useRef<HTMLDivElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const accumulatedScrollRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const unlockedRef = useRef(false);
  const [footerUnlocked, setFooterUnlocked] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    if (footerUnlocked) return;

    const container = containerRef.current;
    if (!container) return;

    const unlockAndReveal = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      setFooterUnlocked(true);
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const deltaY =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight
            : event.deltaY;

      if (deltaY > 0) {
        accumulatedScrollRef.current += deltaY;
        if (accumulatedScrollRef.current >= SCROLL_THRESHOLD) {
          unlockAndReveal();
        }
      } else {
        accumulatedScrollRef.current = Math.max(0, accumulatedScrollRef.current + deltaY);
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      touchStartYRef.current = event.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      const startY = touchStartYRef.current;
      const currentY = event.touches[0]?.clientY;
      if (startY === null || currentY === undefined) return;

      const deltaY = startY - currentY;
      touchStartYRef.current = currentY;
      event.preventDefault();

      if (deltaY > 0) {
        accumulatedScrollRef.current += deltaY * 2;
        if (accumulatedScrollRef.current >= SCROLL_THRESHOLD) {
          unlockAndReveal();
        }
      } else {
        accumulatedScrollRef.current = Math.max(0, accumulatedScrollRef.current + deltaY);
      }
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const isScrollKey =
        event.key === 'ArrowDown' ||
        event.key === 'PageDown' ||
        (event.key === ' ' && !isInteractiveElement(event.target));

      if (isScrollKey) {
        event.preventDefault();
        accumulatedScrollRef.current += 120;
        if (accumulatedScrollRef.current >= SCROLL_THRESHOLD) {
          unlockAndReveal();
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [footerUnlocked]);

  // Trigger smooth reveal only after React commits overflow-y-auto to the DOM
  useEffect(() => {
    if (!footerUnlocked) return;

    const rafId = requestAnimationFrame(() => {
      const scrollEl = containerRef.current;
      const target = footerRef.current;
      if (!scrollEl || !target) return;

      const maxScrollTop = Math.max(
        target.offsetHeight,
        scrollEl.scrollHeight - scrollEl.clientHeight,
      );
      scrollEl.scrollTo({
        top: maxScrollTop,
        behavior: 'smooth',
      });
    });

    return () => cancelAnimationFrame(rafId);
  }, [footerUnlocked]);

  useEffect(() => {
    if (!codeOpen) return;

    const rafId = requestAnimationFrame(() => {
      codeInputRef.current?.focus();
    });

    const handlePointerDown = (event: MouseEvent) => {
      if (
        codeWrapperRef.current &&
        event.target instanceof Node &&
        !codeWrapperRef.current.contains(event.target)
      ) {
        setCodeOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCodeOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [codeOpen]);

  const handleCodeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = inviteCode.trim();
    if (!trimmed) return;
    navigate(`/join/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div
      ref={containerRef}
      data-home-scroll
      className={`no-scrollbar h-svh w-full overflow-x-hidden ${
        footerUnlocked ? 'overflow-y-auto' : 'overflow-y-hidden'
      }`}
    >
      {/* Hero viewport */}
      <section className="relative flex h-svh w-full items-center overflow-hidden">
        {/* Centered hero grid keeping the primary actions closer to center while clearing the cat */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center px-6 sm:px-10 lg:px-14">
          <div className="flex w-full max-w-full flex-col items-start pb-[28svh] sm:max-w-[54%] sm:pb-10 md:max-w-[600px] lg:ml-8">
            <motion.h1
              initial={{ opacity: 0, y: -28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="text-left text-4xl font-extrabold tracking-tight text-brand-sky drop-shadow-[0_3px_12px_rgba(0,0,0,0.34)] sm:text-5xl md:text-6xl lg:text-7xl"
            >
              show up to class, loser
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.55, ease: 'easeOut' }}
              className="mt-4 max-w-xl text-left text-lg font-light leading-relaxed text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.36)] sm:text-xl md:text-2xl"
            >
              i found a lot of funny animal pictures for this site
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0, ease: 'easeOut' }}
              className="mt-9 flex flex-wrap items-start gap-4 sm:gap-5"
            >
              <div className="flex flex-col items-center gap-2">
                <Button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="h-11 cursor-pointer rounded-full bg-brand-sage px-7 text-sm font-semibold text-black shadow-[0_6px_18px_rgba(0,0,0,0.24)] transition-all hover:-translate-y-0.5 hover:bg-brand-sage-hover hover:shadow-[0_10px_24px_rgba(0,0,0,0.28)] sm:h-12 sm:px-8 sm:text-base"
                >
                  Log in
                </Button>
                <Link
                  to="/signup"
                  className="text-xs font-medium text-neutral-700/85 transition-colors hover:text-neutral-950 hover:underline sm:text-sm"
                >
                  Create an account
                </Link>
              </div>

              <div ref={codeWrapperRef} className="relative flex flex-col items-center">
                <Button
                  type="button"
                  aria-expanded={codeOpen}
                  aria-controls="invite-code-dropdown"
                  onClick={() => setCodeOpen((open) => !open)}
                  className="h-11 cursor-pointer rounded-full bg-white px-7 text-sm font-semibold text-black shadow-[0_6px_18px_rgba(0,0,0,0.24)] transition-all hover:-translate-y-0.5 hover:bg-neutral-100 hover:shadow-[0_10px_24px_rgba(0,0,0,0.28)] sm:h-12 sm:px-8 sm:text-base"
                >
                  Have a code?
                </Button>

                <AnimatePresence>
                  {codeOpen && (
                    <motion.form
                      id="invite-code-dropdown"
                      onSubmit={handleCodeSubmit}
                      initial={{ opacity: 0, y: -10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute top-full left-1/2 z-20 mt-2.5 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-black/10 bg-white/95 p-1.5 pl-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.22)] backdrop-blur-xs"
                    >
                      <Input
                        ref={codeInputRef}
                        type="text"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        placeholder="Enter code"
                        aria-label="Invite code"
                        className="h-8 w-28 border-0 bg-transparent px-0 text-sm font-medium tracking-wider text-black shadow-none placeholder:font-normal placeholder:tracking-normal placeholder:text-neutral-400 focus-visible:ring-0"
                      />
                      <Button
                        type="submit"
                        size="icon"
                        disabled={!inviteCode.trim()}
                        aria-label="Join with invite code"
                        className="size-8 shrink-0 cursor-pointer rounded-full bg-brand-sage text-black transition-colors hover:bg-brand-sage-hover disabled:opacity-40"
                      >
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right cat image, flush with the bottom edge */}
        <img
          src={shockedCatImage}
          alt="Cat image. Honestly not sure how to describe it."
          className="pointer-events-none absolute right-0 bottom-0 z-0 max-h-[80svh] w-[clamp(170px,44vw,540px)] object-contain object-bottom-right drop-shadow-[0_12px_28px_rgba(0,0,0,0.22)] select-none"
        />
      </section>

      {/* Solid black lower section revealed once scroll threshold is reached */}
      <footer
        ref={footerRef}
        className="flex min-h-[38svh] w-full flex-col items-center justify-center gap-5 bg-black px-6 py-12 text-center text-white"
      >
        <p className="max-w-lg text-base font-normal tracking-wide text-neutral-200 sm:text-lg">
          theres nothing down here!.
        </p>
        <img
          src={catLaughImage}
          alt="Laughing cat"
          className="h-auto w-36 object-contain opacity-95 select-none sm:w-44"
        />
      </footer>
    </div>
  );
}
