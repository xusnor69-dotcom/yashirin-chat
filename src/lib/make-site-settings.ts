export type MakeSiteSettings = {
  title?: string
  description?: string
  favicon?: string
  customCode?: {
    head?: string
    body?: string
  }
}

export function getMakeSiteSettings(): MakeSiteSettings {
  return {
    title: 'Maxfiy Chat',
    description: 'Shaxsiy yashirin suhbat xonasi',
  }
}
