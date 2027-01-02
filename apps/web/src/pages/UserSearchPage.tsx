import { Search, Users, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import placeholderProfileImage from '@/assets/placeholder_profile_image.webp';
import { DottedFrame } from '@/components/DottedFrame';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CURRENT_USER_PROFILE, MOCK_USERS } from '@/data/mockData';
import { formatJoinedAt } from '@/lib/utils';

export function UserSearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('query') ?? '';
  const trimmedQuery = query.trim().toLowerCase();

  const matches = trimmedQuery
    ? MOCK_USERS.filter((user) => user.displayName.toLowerCase().includes(trimmedQuery))
    : [];

  const handleQueryChange = (value: string) => {
    if (value) {
      setSearchParams({ query: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex w-full max-w-2xl flex-col gap-5"
    >
      {/* Darker grey search bar with magnifying glass icon + divider */}
      <div className="flex h-12 w-full items-center gap-3 rounded-xl border border-slate-400/50 bg-app-search px-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)] transition-shadow focus-within:border-slate-500/70 focus-within:shadow-[0_8px_22px_rgba(15,23,42,0.12)]">
        <Search className="size-4.5 shrink-0 text-app-ink/75" aria-hidden="true" />
        <span aria-hidden="true" className="h-5 w-px shrink-0 bg-slate-500/40" />
        <Input
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Search users..."
          aria-label="Search users"
          className="no-search-cancel h-full flex-1 border-0 bg-transparent px-0 text-sm font-medium text-app-ink shadow-none placeholder:font-normal placeholder:text-app-muted focus-visible:ring-0 sm:text-base"
        />
        {query && (
          <button
            type="button"
            onClick={() => handleQueryChange('')}
            aria-label="Clear search"
            className="flex size-7 cursor-pointer items-center justify-center rounded-full text-app-muted transition-colors hover:bg-black/8 hover:text-app-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Dotted frame for search results or empty state */}
      <DottedFrame className="h-[380px] w-full sm:h-[420px]" contentClassName="flex flex-col gap-3">
        {matches.length === 0 ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm font-medium text-app-muted sm:text-base">
              There&apos;s nothing here...
            </p>
          </div>
        ) : (
          matches.map((user) => (
            <motion.button
              key={user.id}
              type="button"
              onClick={() =>
                navigate(user.id === CURRENT_USER_PROFILE.id ? '/users/me' : `/users/${user.id}`)
              }
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-app-surface px-4 py-3.5 text-left text-app-ink shadow-[0_3px_10px_rgba(15,23,42,0.07)] transition-shadow hover:shadow-[0_6px_18px_rgba(15,23,42,0.12)]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="size-10 shrink-0 overflow-hidden rounded-full ring-2 ring-white/80">
                  <img
                    src={placeholderProfileImage}
                    alt={`${user.displayName} avatar`}
                    className="h-full w-full scale-[1.22] object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-app-ink sm:text-base">
                    {user.displayName}
                  </p>
                  <p className="truncate text-xs text-app-muted">{formatJoinedAt(user.joinedAt)}</p>
                </div>
              </div>

              <Badge
                variant="secondary"
                className="shrink-0 gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-app-muted shadow-2xs"
              >
                <Users className="size-3.5" aria-hidden="true" />
                <span>
                  {user.partialGroups.length} {user.partialGroups.length === 1 ? 'group' : 'groups'}
                </span>
              </Badge>
            </motion.button>
          ))
        )}
      </DottedFrame>
    </motion.section>
  );
}
