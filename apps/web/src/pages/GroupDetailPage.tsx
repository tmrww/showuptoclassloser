import { useParams } from 'react-router';
import { motion } from 'motion/react';
import { getMockGroupById } from '@/data/mockData';

export function GroupDetailPage() {
  const { id } = useParams();
  const group = getMockGroupById(id);

  return (
    <motion.section
      key={id ?? 'group-detail'}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex min-h-[420px] w-full max-w-2xl flex-col items-start justify-start"
    >
      <h1 className="text-2xl font-extrabold tracking-tight text-app-ink sm:text-3xl">
        {group ? group.name : 'GROUP NAME'}
      </h1>
    </motion.section>
  );
}
