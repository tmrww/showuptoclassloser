import { type ReactNode, useEffect, useRef } from 'react';
import { type AnimationPlaybackControls, animate, motion, useMotionValue } from 'motion/react';
import { cn } from '@/lib/utils';

interface DottedFrameProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

const MAX_ELASTIC_PULL = 28;

export function DottedFrame({ children, className, contentClassName }: DottedFrameProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bounceY = useMotionValue(0);
  const resetTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const springControlsRef = useRef<AnimationPlaybackControls | null>(null);
  const isSpringingBackRef = useRef(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const clearResetTimer = () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    };

    const stopSpring = () => {
      springControlsRef.current?.stop();
      springControlsRef.current = null;
      isSpringingBackRef.current = false;
    };

    const runSpringBack = (stiffness = 380, damping = 26, mass = 0.7) => {
      clearResetTimer();
      stopSpring();
      if (bounceY.get() === 0) return;

      isSpringingBackRef.current = true;
      springControlsRef.current = animate(bounceY, 0, {
        type: 'spring',
        stiffness,
        damping,
        mass,
        onComplete: () => {
          isSpringingBackRef.current = false;
          springControlsRef.current = null;
        },
      });
    };

    const scheduleSpringBack = () => {
      clearResetTimer();
      resetTimerRef.current = window.setTimeout(() => {
        runSpringBack();
      }, 95);
    };

    const applyElasticDelta = (deltaY: number) => {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;

      if ((atTop && deltaY < 0) || (atBottom && deltaY > 0)) {
        stopSpring();
        const current = bounceY.get();
        const resistance = 1 - Math.min(Math.abs(current) / MAX_ELASTIC_PULL, 0.85);
        const next = Math.max(
          -MAX_ELASTIC_PULL,
          Math.min(MAX_ELASTIC_PULL, current - deltaY * 0.22 * resistance),
        );
        bounceY.set(next);
        scheduleSpringBack();
      } else if (bounceY.get() !== 0 && !isSpringingBackRef.current) {
        runSpringBack(420, 30, 0.7);
      }
    };

    const handleWheel = (event: WheelEvent) => {
      const deltaY =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * el.clientHeight
            : event.deltaY;
      applyElasticDelta(deltaY);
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
      applyElasticDelta(deltaY * 1.4);
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
      runSpringBack();
    };

    el.addEventListener('wheel', handleWheel, { passive: true });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      clearResetTimer();
      stopSpring();
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [bounceY]);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-app-frame-border bg-app-frame shadow-[inset_0_2px_6px_rgba(15,23,42,0.06),0_10px_28px_rgba(15,23,42,0.08)]',
        className,
      )}
    >
      <div
        ref={scrollRef}
        className="no-scrollbar h-full w-full overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:p-5"
      >
        <motion.div style={{ y: bounceY }} className={cn('min-h-full w-full', contentClassName)}>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
