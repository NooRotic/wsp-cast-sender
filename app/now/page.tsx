import type { Metadata } from 'next';
import NowContent from '@/components/NowContent';
import nowData from '@/data/now.json';
import type { NowData } from '@/lib/now';

// The text of this page lives in data/now.json (/blogthis edits it). "Job search" is in components/NowContent.tsx.
const data: NowData = nowData;

export const metadata: Metadata = {
  title: 'Now | Walter S. Pollard Jr.',
  description: 'What I am working on, building, and reading right now. Updated whenever priorities shift.',
  openGraph: {
    title: 'Now | Walter S. Pollard Jr.',
    description: 'What I am working on, building, and reading right now.',
    type: 'website',
    url: '/now',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Now | Walter S. Pollard Jr.',
    description: 'What I am working on, building, and reading right now.',
  },
};

export default function NowPage() {
  return <NowContent data={data} />;
}
