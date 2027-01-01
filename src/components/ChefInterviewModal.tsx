import { getJobListingForVenue } from '../game/data/jobInterview';
import type { ChefInterviewContext } from '../game/data/chefInterview';
import type { GameState } from '../game/types';
import { JobInterviewModal } from './JobInterviewModal';

interface ChefInterviewModalProps {
  open: boolean;
  context: ChefInterviewContext;
  state: GameState;
  onClose: () => void;
  onComplete: (result: {
    passed: boolean;
    totalScore: number;
    interviewScore: number;
    ipkScore: number;
    context: ChefInterviewContext;
  }) => void;
}

export function ChefInterviewModal({
  open,
  context,
  state,
  onClose,
  onComplete,
}: ChefInterviewModalProps) {
  const venue = context === 'phone' ? 'kantin' : context;
  const listing = getJobListingForVenue(venue);
  const jobId = listing?.jobId || 'boga_kantin_head_chef';

  return (
    <JobInterviewModal
      open={open}
      jobId={jobId}
      state={state}
      onClose={onClose}
      onComplete={(res) =>
        onComplete({
          passed: res.passed,
          totalScore: res.totalScore,
          interviewScore: res.interviewScore,
          ipkScore: res.ipkScore,
          context,
        })
      }
    />
  );
}
