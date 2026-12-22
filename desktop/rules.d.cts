export function isAppUrl(url: string): boolean
export function isGuideUrl(url: string): boolean
export function isExternalUrl(url: string): boolean
export function resolveSitePath(root: string, url: string): { file: string } | null
export function resolveVendorPath(root: string, url: string): string | null
export function mimeType(file: string): string
