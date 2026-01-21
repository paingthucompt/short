// Code generation utilities

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function generateCode(length: number = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return code;
}

// URL validation with security checks
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    
    // Only allow http(s)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }
    
    // Block private/reserved IPs (SSRF protection)
    const hostname = parsed.hostname.toLowerCase();
    
    // Block localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return false;
    }
    
    // Block private IP ranges
    const privatePatterns = [
      /^10\./,
      /^172\.(1[6-9]|2\d|3[01])\./,
      /^192\.168\./,
      /^169\.254\./,
      /^0\./,
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
    ];
    
    for (const pattern of privatePatterns) {
      if (pattern.test(hostname)) {
        return false;
      }
    }
    
    // Block common internal hostnames
    const blockedHosts = ['internal', 'intranet', 'local', 'corp', 'private'];
    for (const blocked of blockedHosts) {
      if (hostname.includes(blocked)) {
        return false;
      }
    }
    
    return true;
  } catch {
    return false;
  }
}

// Code format validation
export function isValidCode(code: string): boolean {
  return /^[a-zA-Z0-9_-]+$/.test(code) && code.length <= 50;
}
