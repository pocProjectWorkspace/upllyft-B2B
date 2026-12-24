import { apiClient } from '@upllyft-b2b/api-client';

export interface CaptchaChallenge {
  /** data: URI of the captcha image. */
  image: string;
  /** Signed token echoed back with the answer so verification works across API replicas. */
  captchaToken: string;
}

/** The API requires a captcha on forgot-password (same flow as registration). */
export async function getCaptcha(): Promise<CaptchaChallenge> {
  const { data } = await apiClient.get<{
    image: string;
    captchaToken?: string;
  }>('/auth/captcha/generate');
  return { image: data.image, captchaToken: data.captchaToken ?? '' };
}
