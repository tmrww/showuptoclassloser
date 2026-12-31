import { Home } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import bgImage from '@/assets/bg.webp';
import { Button } from '@/components/ui/button';

export function NonAuthLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleHomeClick = () => {
    if (location.pathname === '/') {
      const scrollContainer = document.querySelector<HTMLElement>('[data-home-scroll]');
      scrollContainer?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate('/');
  };

  return (
    <div className="relative min-h-svh w-full">
      {/* Shared non-auth background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgImage})` }}
      />

      {/* Top-right button to return to the home root page */}
      <Button
        type="button"
        onClick={handleHomeClick}
        aria-label="Go to home page"
        className="fixed top-5 right-5 z-50 h-10 cursor-pointer gap-2 rounded-full border border-black/10 bg-white/90 px-4 text-sm font-semibold text-black shadow-[0_6px_18px_rgba(0,0,0,0.2)] backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_10px_22px_rgba(0,0,0,0.26)]"
      >
        <Home className="size-4" aria-hidden="true" />
        <span>Home</span>
      </Button>

      <Outlet />
    </div>
  );
}
