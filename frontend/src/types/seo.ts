export type RobotsDirective = 'index, follow' | 'noindex, nofollow'

export interface SeoConfig {
  readonly siteName: string
  readonly title: string
  readonly description: string
  readonly siteUrl: string | null
  readonly allowIndexing: boolean
  readonly robots: RobotsDirective
  readonly themeColor: string
  readonly locale: string
  readonly ogImagePath: string
  readonly ogImageAlt: string
  readonly ogImageWidth: number
  readonly ogImageHeight: number
  readonly twitterCard: 'summary_large_image'
}

export interface SeoEnvInput {
  readonly VITE_SITE_NAME?: string
  readonly VITE_SITE_URL?: string
  readonly VITE_ALLOW_INDEXING?: string
}
