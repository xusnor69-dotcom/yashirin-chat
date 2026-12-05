export type MakeSiteSettings = {
  title?: string
  description?: string
  favicon?: string
  customCode?: {
    head?: string
    body?: string
  }
}

export const makeSiteSettings: MakeSiteSettings = {
  title: 'Maxfiy Chat',
  description: 'Shaxsiy yashirin suhbat xonasi',
}

export function getMakeSiteSettings(): MakeSiteSettings {
  return makeSiteSettings
}

export function sanitizeHtmlAttribute(value?: string | null): string {
  if (!value) return ''
  return String(value).replace(/["'<>&]/g, '')
}
