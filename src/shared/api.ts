import type {
  BootstrapPayload,
  DailyScoreSubmission,
  PracticeResultPayload,
  SubmitDailyResponse,
} from './types.ts';

export type ApiErrorResponse = {
  status: 'error';
  message: string;
};

export type BootstrapResponse = BootstrapPayload;

export type SubmitDailyRequest = DailyScoreSubmission;

export type SubmitDailyApiResponse = SubmitDailyResponse;

export type RecordPracticeRequest = PracticeResultPayload;

export type RecordPracticeResponse = {
  ok: true;
};
