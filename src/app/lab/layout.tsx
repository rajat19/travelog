import type { Metadata } from 'next';
import './lab.css';
import { LabBar } from './_shared/LabBar';
import { TransitionSettler } from './_shared/TransitionLink';

export const metadata: Metadata = {
  title: 'Travelog Lab — art direction prototypes',
  robots: { index: false },
};

/** Prototype shell for issue #14. `data-lab` hides the site header/footer (see lab.css). */
export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-lab>
      <LabBar />
      <TransitionSettler />
      {children}
    </div>
  );
}
