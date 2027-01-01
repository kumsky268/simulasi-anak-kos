import type { JobApplicationLocation } from '../types';
import {
  DEFAULT_INTERVIEW_PASS_THRESHOLD,
  KAFE_INTERVIEW_QUESTIONS,
  KANTIN_INTERVIEW_QUESTIONS,
  computeInterviewIpkScore,
  computeInterviewTotalScore,
  getJobListingById,
  getJobListingForVenue,
  pickJobInterviewQuestions,
  type JobInterviewOpener,
  type JobInterviewOption,
  type JobInterviewQuestion,
} from './jobInterview';

export type ChefInterviewContext = JobApplicationLocation | 'phone';
export type ChefInterviewOption = JobInterviewOption;
export type ChefInterviewQuestion = JobInterviewQuestion;
export type ChefInterviewOpener = JobInterviewOpener;

export const CHEF_INTERVIEW_PASS_THRESHOLD = DEFAULT_INTERVIEW_PASS_THRESHOLD;
export const CHEF_INTERVIEW_QUESTIONS_KANTIN = KANTIN_INTERVIEW_QUESTIONS;
export const CHEF_INTERVIEW_QUESTIONS_KAFE = KAFE_INTERVIEW_QUESTIONS;
export const CHEF_INTERVIEW_QUESTIONS = [
  ...KANTIN_INTERVIEW_QUESTIONS,
  ...KAFE_INTERVIEW_QUESTIONS,
];

export const CHEF_INTERVIEW_OPENERS: Record<ChefInterviewContext, ChefInterviewOpener> = {
  kantin: getJobListingById('boga_kantin_head_chef')!.opener,
  kafe: getJobListingById('boga_kafe_pastry_cook')!.opener,
  phone: getJobListingById('boga_kantin_head_chef')!.phoneOpener!,
};

export const computeChefIpkScore = computeInterviewIpkScore;
export const computeChefTotalScore = computeInterviewTotalScore;

export function pickChefInterviewQuestions(
  context: ChefInterviewContext,
  seed: number
): ChefInterviewQuestion[] {
  if (context === 'phone') {
    return pickJobInterviewQuestions('boga_kantin_head_chef', seed);
  }
  const listing = getJobListingForVenue(context);
  return pickJobInterviewQuestions(listing?.jobId || 'boga_kantin_head_chef', seed);
}
