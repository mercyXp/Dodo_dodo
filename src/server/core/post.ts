import { reddit } from '@devvit/web/server';
import { getDailyChallengeConfig } from '../../shared/daily';

export const createPost = async () => {
  const daily = getDailyChallengeConfig();
  return await reddit.submitCustomPost({
    title: `Dodo Dodo — Daily Challenge (${daily.dateUtc}) • Level ${daily.level} (1–${daily.maxNumber})`,
  });
};
