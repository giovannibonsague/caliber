// The AI companies the panel can talk to. All but Anthropic speak OpenAI's chat format.
// The built-in lists go out of date; "Update list" asks the company for its current ones.
const PROVIDERS = {
  openai: { name: 'OpenAI', base: 'https://api.openai.com/v1', models: ['gpt-6.2-sol', 'gpt-6.3-astra', 'gpt-6.1-sol', 'gpt-6.1-terra', 'gpt-6-luna', 'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.5', 'gpt-5.2'] },
  anthropic: { name: 'Anthropic', base: 'https://api.anthropic.com/v1', models: ['claude-sonnet-5-6', 'claude-opus-5-6', 'claude-fable-5-2', 'claude-haiku-5-5'] },
  google: { name: 'Google', base: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'] },
  xai: { name: 'xAI', base: 'https://api.x.ai/v1', models: ['grok-4.7', 'grok-4.6', 'grok-4.5'] },
  deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com', models: ['deepseek-flash', 'deepseek-v4-pro'] },
  mistral: { name: 'Mistral', base: 'https://api.mistral.ai/v1', models: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest', 'mistral-5-flash', 'mistral-5-nano', 'codestral-latest'] },
  openrouter: { name: 'OpenRouter (many companies)', base: 'https://openrouter.ai/api/v1', models: ['openai/gpt-6.2-sol', 'anthropic/claude-sonnet-5.6', 'google/gemini-4-carbon', 'x-ai/grok-4.7', 'mistralai/mistral-5-flash', 'deepseek/deepseek-v4.1-flash-1214'] },
};

const headers = (provider, key) => ({
  'content-type': 'application/json',
  ...(provider === 'anthropic' ? { 'x-api-key': key, 'anthropic-version': '2023-06-01', ...(typeof window !== 'undefined' && { 'anthropic-dangerous-direct-browser-access': 'true' }) } : { authorization: `Bearer ${key}` }),
});

async function request(fetch, url, options) {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  const error = Array.isArray(body) ? body[0]?.error : body.error;
  if (!res.ok) throw new Error(error?.message || body.message || `Request failed (${res.status})`);
  return body;
}

async function chat(fetch, { provider, model, key, system, messages }) {
  const { base } = PROVIDERS[provider];
  const claude = provider === 'anthropic';
  const body = await request(fetch, `${base}/${claude ? 'messages' : 'chat/completions'}`, {
    method: 'POST',
    headers: headers(provider, key),
    body: JSON.stringify(claude
      ? { model, max_tokens: 1500, system, messages }
      : { model, messages: [{ role: 'system', content: system }, ...messages] }),
  });
  return claude
    ? body.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n')
    : body.choices?.[0]?.message?.content || 'The model sent back no text.';
}

async function listModels(fetch, provider, key) {
  const { base } = PROVIDERS[provider];
  const body = await request(fetch, `${base}/models${provider === 'anthropic' ? '?limit=1000' : ''}`, { headers: headers(provider, key) });
  return (body.data || []).map((m) => String(m.id).replace(/^models\//, ''))
    .filter((id) => !/embed|whisper|tts|transcri|dall-e|image|moderation|audio|realtime|video|ocr|imagine|voice|lyria|veo|live/i.test(id))
    .sort();
}

if (typeof module !== 'undefined') module.exports = { PROVIDERS, chat, listModels };
