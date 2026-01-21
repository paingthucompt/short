import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { query } from '../db/pool.js';

const router = Router();

// Hash IP address for privacy
function hashIP(ip: string): string {
  const salt = process.env.IP_HASH_SALT || 'default-salt';
  return crypto.createHash('sha256').update(ip + salt).digest('hex').substring(0, 16);
}

// Get client IP
function getClientIP(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

// GET /r/:code - Redirect handler
router.get('/:code', async (req: Request, res: Response) => {
  const { code } = req.params;
  
  // Validate code format
  if (!/^[a-zA-Z0-9_-]+$/.test(code) || code.length > 50) {
    return res.status(400).json({ error: 'Invalid code format' });
  }
  
  try {
    // Look up the link
    const result = await query(
      'SELECT id, original_url FROM short_links WHERE code = $1',
      [code]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }
    
    const { id: linkId, original_url } = result.rows[0];
    
    // Log click event asynchronously (fail-open)
    setImmediate(async () => {
      try {
        const ipHash = hashIP(getClientIP(req));
        const referrer = req.headers.referer || req.headers.referrer || null;
        const userAgent = req.headers['user-agent'] || null;
        
        // Insert click event
        await query(
          `INSERT INTO click_events (link_id, code, referrer, user_agent, ip_hash) 
           VALUES ($1, $2, $3, $4, $5)`,
          [linkId, code, referrer, userAgent, ipHash]
        );
        
        // Increment click count
        await query(
          'UPDATE short_links SET click_count = click_count + 1 WHERE id = $1',
          [linkId]
        );
      } catch (error) {
        // Fail silently - never block redirect
        console.error('Click logging error (non-blocking):', error);
      }
    });
    
    // Redirect immediately
    res.redirect(302, original_url);
    
  } catch (error) {
    console.error('Redirect error:', error);
    res.status(500).json({ error: 'Redirect failed' });
  }
});

export { router as redirectRouter };
