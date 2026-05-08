import { Providers } from '@librechat/agents';
import { EModelEndpoint } from 'librechat-data-provider';
import type { AppConfig } from '@librechat/data-schemas';
import { getProviderConfig, providerConfigMap } from './providers';

const buildAppConfig = (
  customEndpoints: Array<{ name: string; baseURL?: string; apiKey?: string }>,
): AppConfig =>
  ({
    endpoints: {
      [EModelEndpoint.custom]: customEndpoints,
    },
  }) as unknown as AppConfig;

describe('getProviderConfig', () => {
  it('resolves vertexai to the Google initializer (issue #13006-followup)', () => {
    const result = getProviderConfig({
      provider: Providers.VERTEXAI,
      appConfig: buildAppConfig([]),
    });

    expect(result.overrideProvider).toBe(Providers.VERTEXAI);
    expect(result.getOptions).toBe(providerConfigMap[EModelEndpoint.google]);
    expect(result.customEndpointConfig).toBeUndefined();
  });

  it('falls back case-insensitively when only a CamelCase match exists', () => {
    // Agent runtime resolved provider to lowercase `"openrouter"`, but the
    // user's `librechat.yaml` declared `name: "OpenRouter"`.
    const appConfig = buildAppConfig([
      { name: 'OpenRouter', baseURL: 'https://openrouter.ai/api/v1', apiKey: 'sk-test' },
    ]);

    const result = getProviderConfig({ provider: 'openrouter', appConfig });

    expect(result.overrideProvider).toBe(Providers.OPENROUTER);
    expect(result.customEndpointConfig?.name).toBe('OpenRouter');
  });

  it('prefers the exact-case match when both casings exist (preserves case-sensitive identity)', () => {
    // Two distinct custom endpoints differing only in case is supported by
    // `loadCustomEndpointsConfig` (the keys are case-preserving). Direct
    // exact-case lookup should win — case-insensitive fallback must not
    // shadow the user's intent.
    const appConfig = buildAppConfig([
      { name: 'OpenRouter', baseURL: 'https://prod.example/v1', apiKey: 'prod' },
      { name: 'openrouter', baseURL: 'https://staging.example/v1', apiKey: 'staging' },
    ]);

    const result = getProviderConfig({ provider: 'openrouter', appConfig });

    expect(result.customEndpointConfig?.baseURL).toBe('https://staging.example/v1');
  });

  it('resolves an exact-case lowercase entry', () => {
    const appConfig = buildAppConfig([
      { name: 'openrouter', baseURL: 'https://openrouter.ai/api/v1', apiKey: 'sk-test' },
    ]);

    const result = getProviderConfig({ provider: 'openrouter', appConfig });

    expect(result.customEndpointConfig?.name).toBe('openrouter');
  });

  it('throws when openrouter has no matching custom endpoint at all', () => {
    expect(() =>
      getProviderConfig({ provider: 'openrouter', appConfig: buildAppConfig([]) }),
    ).toThrow('Provider openrouter not supported');
  });
});
