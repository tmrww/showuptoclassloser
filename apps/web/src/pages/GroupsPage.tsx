import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import placeholderProfileImage from '@/assets/placeholder_profile_image.webp';
import { DottedFrame } from '@/components/DottedFrame';
import { InviteCodeButton } from '@/components/InviteCodeButton';
import { Card } from '@/components/ui/card';
import { MOCK_GROUPS } from '@/data/mockData';

export function GroupsPage() {
  const navigate = useNavigate();

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex w-full max-w-2xl flex-col gap-5"
    >
      {/* Header row: Text 1 ("Your groups") + btn 1 (Have a code? sliding right) */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-app-ink sm:text-3xl">
          Your groups
        </h1>
        <InviteCodeButton
          direction="right"
          buttonClassName="h-9 border border-slate-300/60 px-5 text-xs shadow-[0_6px_16px_rgba(15,23,42,0.12)] hover:shadow-[0_10px_22px_rgba(15,23,42,0.16)] sm:h-10 sm:px-6 sm:text-sm"
        />
      </div>

      {/* Dotted frame housing rectangular rounded grey group cards */}
      <DottedFrame className="h-[380px] w-full sm:h-[430px]">
        <div className="grid grid-cols-1 gap-4 @[18rem]:grid-cols-2 @[32rem]:grid-cols-3">
          {MOCK_GROUPS.map((group) => (
            <motion.div
              key={group.id}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 25 }}
            >
              <Card
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/groups/${group.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    navigate(`/groups/${group.id}`);
                  }
                }}
                className="flex h-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-slate-400/35 bg-app-surface px-4 py-5 text-center shadow-[0_4px_14px_rgba(15,23,42,0.08)] transition-shadow hover:shadow-[0_10px_22px_rgba(15,23,42,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600"
              >
                <div className="size-16 overflow-hidden rounded-full shadow-sm ring-2 ring-white/85 sm:size-20">
                  <img
                    src={placeholderProfileImage}
                    alt={`${group.name} icon`}
                    className="h-full w-full scale-[1.22] object-cover"
                  />
                </div>
                <span className="line-clamp-2 text-sm font-semibold leading-snug text-app-ink">
                  {group.name}
                </span>
              </Card>
            </motion.div>
          ))}
        </div>
      </DottedFrame>
    </motion.section>
  );
}
