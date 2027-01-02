import type { PartialGroup } from '@app/shared';
import { Pencil, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import placeholderProfileImage from '@/assets/placeholder_profile_image.webp';
import { DottedFrame } from '@/components/DottedFrame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CURRENT_USER_PROFILE, getMockGroupIdByName, getMockUserById } from '@/data/mockData';
import { formatJoinedAt } from '@/lib/utils';

interface UserProfilePageProps {
  isMe?: boolean;
}

function PartialGroupRow({ group, onSelect }: { group: PartialGroup; onSelect?: () => void }) {
  const interactive = Boolean(onSelect);
  return (
    <motion.button
      type="button"
      disabled={!interactive}
      onClick={onSelect}
      whileHover={interactive ? { y: -2 } : undefined}
      whileTap={interactive ? { scale: 0.99 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`flex w-full items-center justify-between gap-4 rounded-xl bg-app-surface px-4 py-3.5 text-left text-app-ink shadow-[0_3px_10px_rgba(15,23,42,0.07)] transition-shadow ${
        interactive
          ? 'cursor-pointer hover:shadow-[0_6px_18px_rgba(15,23,42,0.12)]'
          : 'cursor-default'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="size-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white/80">
          <img
            src={placeholderProfileImage}
            alt={group.name}
            className="h-full w-full scale-[1.22] object-cover"
          />
        </div>
        <span className="truncate text-sm font-semibold text-app-ink sm:text-base">
          {group.name}
        </span>
      </div>

      <Badge
        variant="secondary"
        className="shrink-0 gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-app-muted shadow-2xs"
      >
        <Users className="size-3.5" aria-hidden="true" />
        <span>
          {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}
        </span>
      </Badge>
    </motion.button>
  );
}

export function UserProfilePage({ isMe = false }: UserProfilePageProps) {
  const { id } = useParams();
  const navigate = useNavigate();

  const profileKey = isMe ? 'me' : (id ?? 'me');
  const profile = isMe ? CURRENT_USER_PROFILE : getMockUserById(id);
  const isOwnProfile = isMe || id === CURRENT_USER_PROFILE.id;

  return (
    <motion.section
      key={profileKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex w-full max-w-2xl flex-col items-start gap-8"
    >
      {/* Profile header: flush left with the box below, "(this is you)" top-right for own profile */}
      <div className="flex w-full items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col items-start gap-4 @[26rem]:flex-row @[26rem]:items-center @[26rem]:gap-6">
          {/* Avatar circle + bottom-right edit button */}
          <div className="relative shrink-0">
            <div className="size-24 overflow-hidden rounded-full shadow-[0_10px_26px_rgba(15,23,42,0.16)] ring-3 ring-white/90 sm:size-28">
              <img
                src={placeholderProfileImage}
                alt={`${profile.displayName} profile`}
                className="h-full w-full scale-[1.22] object-cover"
              />
            </div>

            {isOwnProfile && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Edit profile image"
                className="absolute right-0 bottom-0 size-8 cursor-pointer rounded-full border-slate-300/80 bg-white/95 text-app-ink shadow-[0_4px_12px_rgba(15,23,42,0.16)] transition-transform hover:scale-105 hover:bg-white"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>

          <div className="flex min-w-0 flex-col items-start text-left">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-app-ink sm:text-3xl">
                {profile.displayName}
              </h1>
              {isOwnProfile && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Edit display name"
                  className="size-7 shrink-0 cursor-pointer rounded-lg text-app-muted transition-colors hover:bg-black/6 hover:text-app-ink"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>

            <p className="mt-0.5 text-xs font-semibold tracking-wide text-app-muted sm:text-sm">
              {formatJoinedAt(profile.joinedAt)}
            </p>

            <div className="mt-2.5 flex items-start gap-2">
              <p className="max-w-md text-sm leading-relaxed text-app-ink/85 sm:text-base">
                {profile.introduction}
              </p>
              {isOwnProfile && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Edit description"
                  className="size-7 shrink-0 cursor-pointer rounded-lg text-app-muted transition-colors hover:bg-black/6 hover:text-app-ink"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {isOwnProfile && (
          <span className="shrink-0 pt-1 text-xs font-medium text-app-muted/80 sm:text-sm">
            (this is you)
          </span>
        )}
      </div>

      {/* Dotted frame housing PartialGroup rows */}
      <DottedFrame className="h-[320px] w-full sm:h-[360px]" contentClassName="flex flex-col gap-3">
        {profile.partialGroups.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm font-medium text-app-muted">No groups yet.</p>
          </div>
        ) : (
          profile.partialGroups.map((group, index) => {
            const mockGroupId = getMockGroupIdByName(group.name);
            return (
              <PartialGroupRow
                key={`${group.name}-${index}`}
                group={group}
                onSelect={mockGroupId ? () => navigate(`/groups/${mockGroupId}`) : undefined}
              />
            );
          })
        )}
      </DottedFrame>
    </motion.section>
  );
}
