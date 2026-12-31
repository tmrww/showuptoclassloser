import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import placeholderProfileImage from '@/assets/placeholder_profile_image.webp';
import { Button } from '@/components/ui/button';

export function JoinPage() {
  const navigate = useNavigate();

  return (
    <main className="no-scrollbar relative flex h-svh w-full flex-col items-center justify-center gap-7 overflow-hidden px-4">
      <motion.h1
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="text-center text-3xl font-extrabold tracking-tight text-brand-sky drop-shadow-[0_3px_12px_rgba(0,0,0,0.34)] sm:text-4xl md:text-5xl"
      >
        You&apos;ve been invited to:
      </motion.h1>

      {/* Light-gray flat-top hexagon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="relative drop-shadow-[0_18px_32px_rgba(0,0,0,0.28)]"
      >
        <div
          className="relative flex aspect-[1.1547/1] w-[300px] flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-[#b6bcc5] to-[#a0a7b2] px-12 text-center sm:w-[370px]"
          style={{
            clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
          }}
        >
          {/* Crop past baked-in checkerboard margin of placeholder_profile_image.webp */}
          <div className="size-20 overflow-hidden rounded-full shadow-md ring-2 ring-white/65 sm:size-24">
            <img
              src={placeholderProfileImage}
              alt="Group profile"
              className="h-full w-full scale-[1.22] object-cover"
            />
          </div>
          <p className="mt-1 text-base font-bold tracking-wide text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.25)] sm:text-lg">
            NAME PLACEHOLDER
          </p>
          <p className="text-xs font-medium tracking-wider text-neutral-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.22)] sm:text-sm">
            MEMBERCOUNT PLACEHOLDER
          </p>
        </div>

        {/* Crisp inner highlight edge along the hexagon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 115.47 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon
            points="28.87,1 86.6,1 114.47,50 86.6,99 28.87,99 1,50"
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.5"
          />
        </svg>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.24, ease: 'easeOut' }}
      >
        <Button
          type="button"
          onClick={() => navigate('/users/me')}
          className="h-11 cursor-pointer rounded-full bg-brand-sage px-8 text-sm font-semibold text-black shadow-[0_6px_18px_rgba(0,0,0,0.24)] transition-all hover:-translate-y-0.5 hover:bg-brand-sage-hover hover:shadow-[0_10px_24px_rgba(0,0,0,0.28)] sm:h-12 sm:px-9 sm:text-base"
        >
          Accept Invite
        </Button>
      </motion.div>
    </main>
  );
}
