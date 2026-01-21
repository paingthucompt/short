/**
 * Generate a random alphanumeric code
 * @param length - Length of the code (default: 8)
 * @returns Random code string
 */
export const generateCode = (length: number = 8): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Generate a unique code with collision checking
 * @param length - Length of the code
 * @param existingCodes - Array of existing codes to check against
 * @param maxRetries - Maximum number of retries (default: 10)
 * @returns Unique code string
 */
export const generateUniqueCode = (
  length: number = 8,
  existingCodes: string[],
  maxRetries: number = 10
): string => {
  const existingSet = new Set(existingCodes);
  
  for (let i = 0; i < maxRetries; i++) {
    const code = generateCode(length);
    if (!existingSet.has(code)) {
      return code;
    }
  }
  
  // Fallback: generate longer code to reduce collision chance
  return generateCode(length + 2);
};

/**
 * Validate URL format (only http/https allowed)
 */
export const isValidUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

/**
 * Validate code format (alphanumeric, underscore, hyphen only)
 */
export const isValidCode = (code: string): boolean => {
  return /^[a-zA-Z0-9_-]+$/.test(code);
};
