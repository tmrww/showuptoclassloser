import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { SIDEBAR_TABS } from '@/config/navigation';
import { cn } from '@/lib/utils';

const SIDEBAR_STORAGE_KEY = 'app_sidebar_open';
const SIDEBAR_WIDTH = 244;
const COMPACT_MEDIA_QUERY = '(max-width: 639px)';
const SIDEBAR_SPRING = { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 } as const;

function readInitialCompact(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}

function readInitialSidebarState(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = window.sessionStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (saved !== null) return saved === 'true';
  return !window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}

export function AuthLayout() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(readInitialSidebarState);
  const [isCompact, setIsCompact] = useState<boolean>(readInitialCompact);

  useEffect(() => {
    window.sessionStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarOpen));
  }, [sidebarOpen]);

  useEffect(() => {
    const mql = window.matchMedia(COMPACT_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setIsCompact(event.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  return (
    <div className="relative flex h-svh w-full overflow-hidden bg-app-bg text-app-ink">
      {/* Subtle backdrop on compact screens when overlay sidebar is open */}
      <AnimatePresence>
        {isCompact && sidebarOpen && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/20 backdrop-blur-[1px]"
          />
        )}
      </AnimatePresence>

      {/* Collapsible sidebar that stays open/closed across logged-in routes */}
      <motion.aside
        initial={false}
        animate={
          isCompact
            ? { width: SIDEBAR_WIDTH, x: sidebarOpen ? 0 : -SIDEBAR_WIDTH }
            : { width: sidebarOpen ? SIDEBAR_WIDTH : 0, x: 0 }
        }
        transition={SIDEBAR_SPRING}
        aria-hidden={!sidebarOpen}
        className={cn(
          'h-full shrink-0 overflow-hidden bg-app-sidebar shadow-[4px_0_24px_rgba(15,23,42,0.12)]',
          isCompact ? 'fixed inset-y-0 left-0 z-40' : 'relative z-20',
          !sidebarOpen && 'pointer-events-none',
        )}
      >
        <div
          style={{ width: SIDEBAR_WIDTH }}
          className="flex h-full flex-col justify-between px-4 py-6"
        >
          <div>
            {/* Text 1 (black) */}
            <div className="px-2 pb-6">
              <p className="truncate text-lg font-extrabold tracking-tight text-black">
                The quick brown fox
              </p>
            </div>

            {/* Easy-to-edit nav tabs driven by SIDEBAR_TABS */}
            <nav aria-label="Main navigation" className="flex flex-col gap-2">
              {SIDEBAR_TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <NavLink
                    key={tab.id}
                    to={tab.to}
                    end={tab.end}
                    tabIndex={sidebarOpen ? 0 : -1}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98]',
                        isActive
                          ? 'bg-white/90 text-black shadow-[0_6px_16px_rgba(15,23,42,0.12)]'
                          : 'bg-white/35 text-black/85 hover:bg-white/65 hover:text-black hover:shadow-[0_4px_12px_rgba(15,23,42,0.08)]',
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0 opacity-85 transition-transform group-hover:scale-105" />
                    <span className="truncate">{tab.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Bottom user info: Text 2 (black) and Text 3 (grey) */}
          <div className="border-t border-black/10 px-2 pt-4">
            <p className="truncate text-sm font-bold text-black">The quick brown fox</p>
            <p className="mt-0.5 truncate text-xs font-medium text-neutral-600">
              The quick brown fox
            </p>
          </div>
        </div>
      </motion.aside>

      {/* Main usable display area — content stays centered inside this remaining space */}
      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Rounded square sidebar toggle with shifting inner chevron */}
        <motion.button
          type="button"
          onClick={() => setSidebarOpen((open) => !open)}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={sidebarOpen}
          initial={false}
          animate={{ x: isCompact && sidebarOpen ? SIDEBAR_WIDTH - 4 : 0 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          transition={SIDEBAR_SPRING}
          className="group absolute top-5 left-5 z-40 flex size-10 cursor-pointer items-center justify-center rounded-xl border border-slate-400/50 bg-white/85 text-app-ink shadow-[0_6px_16px_rgba(15,23,42,0.12)] backdrop-blur-xs transition-colors hover:bg-white"
        >
          <motion.span
            initial={false}
            animate={{
              rotate: sidebarOpen ? 0 : 180,
              x: sidebarOpen ? -1 : 1,
            }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="flex items-center justify-center"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </motion.span>
        </motion.button>

        <main className="no-scrollbar flex h-full w-full flex-1 flex-col items-center overflow-y-auto px-5 py-18 sm:px-9 md:px-14">
          <div className="@container my-auto flex w-full max-w-3xl flex-col items-center">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
