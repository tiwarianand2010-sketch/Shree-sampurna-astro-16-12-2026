import { safeGetItem, safeSetItem } from '../utils/safeStorage';

export type AiQuestionMode = 'quick' | 'detailed';

export const AI_CREDITS_STORAGE_KEY = 'ssa_ai_credits_v1';
export const DAILY_FREE_CREDITS = 2;
export const CREDIT_RESET_MS = 24 * 60 * 60 * 1000;

export interface AiCreditState {
  credits: number;
  lastResetAt: number;
}

export function getQuestionCreditCost(mode: AiQuestionMode): 1 | 2 {
  return mode === 'detailed' ? 2 : 1;
}

function persistCreditState(state: AiCreditState): AiCreditState {
  try {
    safeSetItem(AI_CREDITS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors in restricted WebViews
  }
  return state;
}

export function getAiCreditState(now: number = Date.now()): AiCreditState {
  try {
    const raw = safeGetItem(AI_CREDITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiCreditState>;
      const credits =
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
          ? Math.floor(parsed.credits)
          : DAILY_FREE_CREDITS;
      const lastResetAt =
        typeof parsed.lastResetAt === 'number' && Number.isFinite(parsed.lastResetAt)
          ? parsed.lastResetAt
          : 0;

      if (lastResetAt > 0 && now - lastResetAt < CREDIT_RESET_MS) {
        return { credits, lastResetAt };
      }
    }
  } catch {
    // Reset cleanly if corrupted
  }

  return persistCreditState({
    credits: DAILY_FREE_CREDITS,
    lastResetAt: now,
  });
}

export function deductAiCredits(cost: 1 | 2): {
  allowed: boolean;
  state: AiCreditState;
} {
  const current = getAiCreditState();
  if (current.credits < cost) {
    return { allowed: false, state: current };
  }
  const updated = persistCreditState({
    credits: current.credits - cost,
    lastResetAt: current.lastResetAt,
  });
  return { allowed: true, state: updated };
}

export function grantAdRewardCredit(amount: number = 1): AiCreditState {
  const current = getAiCreditState();
  return persistCreditState({
    credits: current.credits + Math.max(1, Math.floor(amount)),
    lastResetAt: current.lastResetAt,
  });
}
