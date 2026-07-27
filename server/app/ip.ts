import type { Request } from 'express'

export function getRequestIP(req: Request): string | null {
  // Try req.ip (set by Express with trust proxy)
  if (req.ip) return req.ip

  // Try x-forwarded-for header
  let x_forwarded_for = req.headers['x-forwarded-for']
  if (x_forwarded_for) {
    let ip = Array.isArray(x_forwarded_for)
      ? x_forwarded_for[0]
      : x_forwarded_for.split(',')[0]
    return ip?.trim() || null
  }

  // Try x-real-ip header (used by nginx)
  let x_real_ip = req.headers['x-real-ip']
  if (x_real_ip) {
    return Array.isArray(x_real_ip) ? x_real_ip[0] : x_real_ip
  }

  // Fallback to socket remote address
  return req.socket?.remoteAddress || null
}

/**
 * Placeholder until the geo_ip / geo_ip_parts tables are migrated.
 * The template stores the lookup result in request_log.geo_ip_id.
 */
export async function logIPInfo(_ip: string, _log_id: number) {}
