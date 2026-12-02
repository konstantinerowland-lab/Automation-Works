// One structured Claude call, charged through the spending cap.
// Sonnet 5.5 calls opt into server-side fallback (if a request is declined, Anthropic retries it
// on its recommended fallback model in the same call). Haiku 5.5 has no server-side fallback.
import Anthropic from '@anthropic-ai/sdk';
import { claudeCostMicros, claudeMaxMicros, imageMaxMicros } from './budget.js';
import { QC } from './config.js';

export class AgentError extends Error {
  constructor(message, costMicros = 0) {
    super(message);
    this.name = 'AgentError';
    this.costMicros = costMicros;
  }
}

let client;
const getClient = () => (client ||= new Anthropic());

const SUPPORTS_FALLBACK = new Set(['claude-sonnet-5-5', 'claude-opus-5-5']);

/**
 * @param {object} o
 * @param {ReturnType<import('./budget.js').createBudget>} o.budget
 * @param {string} o.agent      agent key, for the spending log
 * @param {string} o.model
 * @param {string} o.system     stable instructions (cached)
 * @param {string|object[]} o.prompt  the request for this call: text, or content blocks (text and images)
 * @param {object} o.schema     JSON schema the answer must follow
 * @param {number} o.maxTokens
 * @param {'low'|'medium'|'high'} [o.effort]
 * @param {string} [o.videoId]
 * @param {string} [o.detail]   short note for the spending log
 * @param {object} [o.client]   injected client (tests)
 * @param {string} [o.service]  spending-log service key (default "claude")
 */
export async function askClaude({ budget, agent, model, system, prompt, schema, maxTokens, effort = 'medium', videoId, detail, client: injected, service = 'claude' }) {
  const anthropic = injected || getClient();
  const blocks = Array.isArray(prompt) ? prompt : null;
  const textChars = blocks ? blocks.filter((b) => b.type === 'text').reduce((n, b) => n + b.text.length, 0) : prompt.length;
  const images = blocks ? blocks.filter((b) => b.type === 'image').length : 0;
  const maxMicros = claudeMaxMicros(model, system.length + textChars + JSON.stringify(schema).length, maxTokens) + imageMaxMicros(model, images, QC.imageMaxTokens);

  return budget.charge({ service, agent, videoId, maxMicros, detail }, async () => {
    const params = {
      model,
      max_tokens: maxTokens,
      cache_control: { type: 'ephemeral' },
      system,
      messages: [{ role: 'user', content: prompt }],
      output_config: { effort, format: { type: 'json_schema', schema } },
    };
    let response;
    try {
      response = SUPPORTS_FALLBACK.has(model)
        ? await anthropic.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
        : await anthropic.messages.create(params);
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) throw new AgentError('Claude is rate limiting requests. Will retry on the next run.');
      if (error instanceof Anthropic.AuthenticationError) throw new AgentError('The Claude API key is missing or invalid.');
      if (error instanceof Anthropic.APIError) throw new AgentError(`Claude API error ${error.status}.`);
      throw error;
    }

    const micros = claudeCostMicros(response.model || model, response.usage);
    const note = `${detail || agent} · ${response.model || model}`;
    if (response.stop_reason === 'refusal') throw new AgentError('Claude declined this request.', micros);
    if (response.stop_reason === 'max_tokens') throw new AgentError('The answer was cut off before it finished.', micros);
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      throw new AgentError('Claude returned an answer that could not be read.', micros);
    }
    return { value, micros, detail: note };
  });
}
