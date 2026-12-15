import { buildSeoConfig } from '../shared/utils/seo'
import type { SeoConfig, SeoEnvInput } from '../types/seo'
import { hasPlaceholders } from './product'
import { site } from './site'

export function createSeoConfig(
  env: SeoEnvInput,
  hasPlaceholderContent: boolean = hasPlaceholders,
): SeoConfig {
  return buildSeoConfig(env, hasPlaceholderContent, site.name)
}

export const seo = createSeoConfig({
  VITE_SITE_NAME: import.meta.env.VITE_SITE_NAME,
  VITE_SITE_URL: import.meta.env.VITE_SITE_URL,
  VITE_ALLOW_INDEXING: import.meta.env.VITE_ALLOW_INDEXING,
})
