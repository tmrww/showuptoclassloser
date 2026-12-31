import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface InviteCodeButtonProps {
  direction?: 'down' | 'right';
  buttonClassName?: string;
}

export function InviteCodeButton({ direction = 'down', buttonClassName }: InviteCodeButtonProps) {
  const navigate = useNavigate();
  const dropdownId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) return;

    const rafId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handlePointerDown = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        event.target instanceof Node &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setOpen(false);
    navigate(`/join/${encodeURIComponent(trimmed)}`);
  };

  const isRight = direction === 'right';

  return (
    <div
      ref={wrapperRef}
      className={cn('relative flex max-w-full items-center', isRight ? 'flex-row' : 'flex-col')}
    >
      <Button
        type="button"
        aria-expanded={open}
        aria-controls={dropdownId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'h-11 shrink-0 cursor-pointer rounded-full bg-white px-7 text-sm font-semibold text-black shadow-[0_6px_18px_rgba(0,0,0,0.24)] transition-all hover:-translate-y-0.5 hover:bg-neutral-100 hover:shadow-[0_10px_24px_rgba(0,0,0,0.28)] sm:h-12 sm:px-8 sm:text-base',
          buttonClassName,
        )}
      >
        Have a code?
      </Button>

      <AnimatePresence>
        {open &&
          (isRight ? (
            <motion.div
              key="right-drawer"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 'auto', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="-my-4 shrink-0 overflow-hidden py-4"
            >
              <form
                id={dropdownId}
                onSubmit={handleSubmit}
                className="mr-1 ml-2.5 flex items-center gap-1.5 rounded-full border border-black/10 bg-white/95 p-1.5 pl-3.5 shadow-[0_8px_20px_rgba(15,23,42,0.16)] backdrop-blur-xs"
              >
                <Input
                  ref={inputRef}
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter code"
                  aria-label="Invite code"
                  className="h-8 w-24 border-0 bg-transparent px-0 text-sm font-medium tracking-wider text-black shadow-none placeholder:font-normal placeholder:tracking-normal placeholder:text-neutral-400 focus-visible:ring-0 sm:w-28"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!code.trim()}
                  aria-label="Join with invite code"
                  className="size-8 shrink-0 cursor-pointer rounded-full bg-brand-sage text-black transition-colors hover:bg-brand-sage-hover disabled:opacity-40"
                >
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </form>
            </motion.div>
          ) : (
            <motion.form
              key="down-drawer"
              id={dropdownId}
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="absolute top-full left-1/2 z-20 mt-2.5 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-black/10 bg-white/95 p-1.5 pl-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.22)] backdrop-blur-xs"
            >
              <Input
                ref={inputRef}
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter code"
                aria-label="Invite code"
                className="h-8 w-28 border-0 bg-transparent px-0 text-sm font-medium tracking-wider text-black shadow-none placeholder:font-normal placeholder:tracking-normal placeholder:text-neutral-400 focus-visible:ring-0"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!code.trim()}
                aria-label="Join with invite code"
                className="size-8 shrink-0 cursor-pointer rounded-full bg-brand-sage text-black transition-colors hover:bg-brand-sage-hover disabled:opacity-40"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </motion.form>
          ))}
      </AnimatePresence>
    </div>
  );
}
