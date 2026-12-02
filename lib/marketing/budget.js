// Strict spending cap. Every paid step goes through `charge()`:
//   1. reserve the WORST-CASE cost (refused if it would cross the daily or monthly cap),
//   2. run the step,
//   3. settle the reservation to the real cost reported by the service.
// Because reservations count toward the totals, the cap can't be crossed even by parallel work.
import { USD, DEFAULT_MONTHLY_CAP_USD, WARN_AT, CLAUDE_RATES } from './config.js';
import { localParts, daysInMonth } from './time.js';

export class CapReachedError extends Error {
  constructor(which) {
    super(which === 'monthly' ? 'Monthly spending cap reached' : 'Daily spending cap reached');
    this.name = 'CapReachedError';
    this.which = which;
  }
}

export const usdToMicros = (usd) => Math.round(Number(usd) * USD);

/** Exact charge for one Claude response, from its token usage and the model that answered. */
export function claudeCostMicros(model, usage = {}) {
  const r = CLAUDE_RATES[model] || CLAUDE_RATES['claude-opus-5-5'];
  // Rates are USD per million tokens, so tokens x rate is already in micro-dollars.
  return Math.ceil(
    (usage.input_tokens || 0) * r.input +
      (usage.output_tokens || 0) * r.output +
      (usage.cache_read_input_tokens || 0) * r.cacheRead +
      (usage.cache_creation_input_tokens || 0) * r.cacheWrite,
  );
}

/** Worst case for a Claude call: generous input estimate plus every allowed output token. */
export function claudeMaxMicros(model, inputChars, maxTokens) {
  const r = CLAUDE_RATES[model] || CLAUDE_RATES['claude-opus-5-5'];
  const inputTokens = Math.ceil(inputChars / 2.5) + 500; // tokens are ~4 chars; 2.5 keeps it an over-estimate
  return Math.ceil(inputTokens * Math.max(r.input, r.cacheWrite) + maxTokens * r.output);
}

/** Worst case for `count` images sent to Claude (each image billed as input tokens). */
export function imageMaxMicros(model, count, tokensPerImage) {
  const r = CLAUDE_RATES[model] || CLAUDE_RATES['claude-opus-5-5'];
  return Math.ceil(count * tokensPerImage * Math.max(r.input, r.cacheWrite));
}

export function createBudget({ store, now = () => new Date() }) {
  async function caps() {
    const monthlyUsd = Number(await store.getSetting('monthly_cap_usd', DEFAULT_MONTHLY_CAP_USD));
    const monthly = usdToMicros(monthlyUsd);
    let daily = Math.floor(monthly / daysInMonth(now()));
    // A one-day limit set by the owner ("$10 for today") replaces the daily share for that day only.
    const override = await store.getSetting('daily_cap_override', null);
    if (override && override.day === localParts(now()).day && Number(override.usd) > 0) daily = Math.min(monthly, usdToMicros(override.usd));
    return { monthly, daily };
  }

  async function status() {
    const { day, month } = localParts(now());
    const { monthly, daily } = await caps();
    const totals = await store.spendTotals(day, month);
    return {
      day, month,
      today: totals.day, monthTotal: totals.month, byService: totals.byService,
      dailyCap: daily, monthlyCap: monthly,
      warning: totals.month >= monthly * WARN_AT,
      dailyStopped: totals.day >= daily,
      monthlyStopped: totals.month >= monthly,
    };
  }

  /**
   * Reserve `maxMicros`, run `fn`, then record what it really cost.
   * `fn` returns { value, micros } (micros = real cost). If `fn` throws, any
   * `error.costMicros` it carries is recorded (otherwise nothing is charged).
   */
  async function charge({ service, agent, videoId, maxMicros, detail }, fn) {
    const { day, month } = localParts(now());
    const { monthly, daily } = await caps();
    const max = Math.max(1, Math.ceil(maxMicros));
    const id = await store.reserve({ service, agent, videoId, micros: max, day, month, dailyCap: daily, monthlyCap: monthly, detail });
    if (!id) {
      const totals = await store.spendTotals(day, month);
      throw new CapReachedError(totals.month + max > monthly ? 'monthly' : 'daily');
    }
    try {
      const { value, micros, detail: settledDetail } = await fn();
      await store.settle(id, micros, settledDetail);
      return value;
    } catch (error) {
      await store.settle(id, Number(error?.costMicros) || 0);
      throw error;
    }
  }

  /** Reserve now, settle later (for jobs collected on a later round). Returns the ledger id. */
  async function hold({ service, agent, videoId, maxMicros, detail }) {
    const { day, month } = localParts(now());
    const { monthly, daily } = await caps();
    const max = Math.max(1, Math.ceil(maxMicros));
    const id = await store.reserve({ service, agent, videoId, micros: max, day, month, dailyCap: daily, monthlyCap: monthly, detail });
    if (!id) {
      const totals = await store.spendTotals(day, month);
      throw new CapReachedError(totals.month + max > monthly ? 'monthly' : 'daily');
    }
    return id;
  }
  const settle = (id, micros, detail) => store.settle(id, micros, detail);

  return { caps, status, charge, hold, settle };
}
