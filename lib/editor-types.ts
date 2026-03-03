export type TemplateType = 'single-app' | 'multi-app' | 'single-tool' | 'feature'

export interface GradientStop {
  id: string
  color: string
  position: number
}

export interface CustomGradient {
  id: string
  type: 'linear' | 'radial' | 'conic'
  angle: number
  stops: GradientStop[]
  radialShape?: 'circle' | 'ellipse'
}

export interface LogoAsset {
  id: string
  url: string
  x?: number
  y?: number
  size?: number
}

export interface TemplateData {
  themePreset: 'automation-mint' | 'enterprise-blueprint' | 'data-flow-dark'
  appName: string
  tagline: string
  supportingText: string
  ctaText: string
  appLogo: string
  appLogos: LogoAsset[]
  gradient: string
  customGradient?: CustomGradient
  format: 'square'
  copyText: string
  hashtags: string[]
  logoX: number
  logoY: number
  logoWidth: number
  logoHeight: number
  appLogoX: number
  appLogoY: number
  appLogoSize: number
  singleKonnectifyIconX: number
  singleKonnectifyIconY: number
  singleKonnectifyIconSize: number
  multiKonnectifyIconX: number
  multiKonnectifyIconY: number
  multiKonnectifyIconSize: number
  badgeText: string
  badgeX: number
  badgeY: number
  appNameX: number
  appNameY: number
  appNameFontSize: number
  appNameColor: string
  appNameFontFamily: 'sans' | 'serif' | 'mono'
  appNameFontWeight: 400 | 500 | 600 | 700 | 800
  taglineX: number
  taglineY: number
  taglineFontSize: number
  taglineColor: string
  taglineFontFamily: 'sans' | 'serif' | 'mono'
  taglineFontWeight: 400 | 500 | 600 | 700 | 800
  supportingTextX: number
  supportingTextY: number
  supportingTextFontSize: number
  supportingTextColor: string
  supportingTextFontFamily: 'sans' | 'serif' | 'mono'
  supportingTextFontWeight: 400 | 500 | 600 | 700 | 800
  ctaTextX: number
  ctaTextY: number
  ctaTextFontSize: number
  ctaTextColor: string
  ctaTextFontFamily: 'sans' | 'serif' | 'mono'
  ctaTextFontWeight: 400 | 500 | 600 | 700 | 800
  showPlacementGrid: boolean
}

export type CanvasElementId =
  | 'konnectify-logo'
  | 'badge'
  | 'konnectify-icon'
  | 'app-logo'
  | 'app-name'
  | 'tagline'
  | 'supporting-text'
  | 'cta-text'
  | `multi-logo-${number}`
