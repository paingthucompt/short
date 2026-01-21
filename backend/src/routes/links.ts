import { Router, Response } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth, requireClient, requireAdmin, AuthRequest } from '../middleware/auth.js';
import { publicLinkLimiter } from '../middleware/rateLimit.js';
import { generateCode, isValidUrl, isValidCode } from '../utils/validation.js';

const router = Router();

// Schemas
const createLinkSchema = z.object({
  original_url: z.string().url().max(2048),
  custom_code: z.string().regex(/^[a-zA-Z0-9_-]*$/).max(50).optional(),
});

const updateLinkSchema = z.object({
  original_url: z.string().url().max(2048).optional(),
  code: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(50).optional(),
});

// POST /api/links/public - Create link without auth
router.post('/public', publicLinkLimiter, async (req, res: Response) => {
  try {
    const { original_url, custom_code } = createLinkSchema.parse(req.body);
    
    // Validate URL (additional security checks)
    if (!isValidUrl(original_url)) {
      return res.status(400).json({ error: 'Invalid or blocked URL' });
    }
    
    // Generate or validate code
    let code = custom_code?.trim();
    if (code) {
      // Check if code exists
      const existing = await query('SELECT id FROM short_links WHERE code = $1', [code]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Code already taken' });
      }
    } else {
      // Generate unique code
      let attempts = 0;
      do {
        code = generateCode(6);
        const existing = await query('SELECT id FROM short_links WHERE code = $1', [code]);
        if (existing.rows.length === 0) break;
        attempts++;
      } while (attempts < 10);
      
      if (attempts >= 10) {
        return res.status(500).json({ error: 'Failed to generate unique code' });
      }
    }
    
    // Insert link (no owner for public links)
    const result = await query(
      'INSERT INTO short_links (code, original_url) VALUES ($1, $2) RETURNING id, code',
      [code, original_url]
    );
    
    res.status(201).json({
      id: result.rows[0].id,
      code: result.rows[0].code,
      short_url: `${req.protocol}://${req.get('host')}/r/${code}`,
    });
    
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Create public link error:', error);
    res.status(500).json({ error: 'Failed to create link' });
  }
});

// GET /api/links - Get user's links (admin sees all, client sees own)
router.get('/', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.user!.roles.includes('admin');
    
    let result;
    if (isAdmin) {
      result = await query(
        'SELECT * FROM short_links ORDER BY created_at DESC'
      );
    } else {
      result = await query(
        'SELECT * FROM short_links WHERE owner_id = $1 ORDER BY created_at DESC',
        [req.user!.id]
      );
    }
    
    res.json({ links: result.rows });
    
  } catch (error) {
    console.error('Get links error:', error);
    res.status(500).json({ error: 'Failed to get links' });
  }
});

// POST /api/links - Create link with auth
router.post('/', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const { original_url, custom_code } = createLinkSchema.parse(req.body);
    
    if (!isValidUrl(original_url)) {
      return res.status(400).json({ error: 'Invalid or blocked URL' });
    }
    
    let code = custom_code?.trim();
    if (code) {
      const existing = await query('SELECT id FROM short_links WHERE code = $1', [code]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Code already taken' });
      }
    } else {
      let attempts = 0;
      do {
        code = generateCode(8);
        const existing = await query('SELECT id FROM short_links WHERE code = $1', [code]);
        if (existing.rows.length === 0) break;
        attempts++;
      } while (attempts < 10);
    }
    
    const result = await query(
      'INSERT INTO short_links (code, original_url, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [code, original_url, req.user!.id]
    );
    
    res.status(201).json({ link: result.rows[0] });
    
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Create link error:', error);
    res.status(500).json({ error: 'Failed to create link' });
  }
});

// PUT /api/links/:id - Update link
router.put('/:id', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updates = updateLinkSchema.parse(req.body);
    const isAdmin = req.user!.roles.includes('admin');
    
    // Check ownership
    const linkResult = await query('SELECT * FROM short_links WHERE id = $1', [id]);
    if (linkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }
    
    const link = linkResult.rows[0];
    if (!isAdmin && link.owner_id !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to update this link' });
    }
    
    // Check if new code is taken
    if (updates.code && updates.code !== link.code) {
      const existing = await query('SELECT id FROM short_links WHERE code = $1', [updates.code]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Code already taken' });
      }
    }
    
    // Build update query
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    
    if (updates.original_url) {
      fields.push(`original_url = $${paramIndex++}`);
      values.push(updates.original_url);
    }
    if (updates.code) {
      fields.push(`code = $${paramIndex++}`);
      values.push(updates.code);
    }
    
    if (fields.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }
    
    values.push(id);
    const result = await query(
      `UPDATE short_links SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    
    res.json({ link: result.rows[0] });
    
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Update link error:', error);
    res.status(500).json({ error: 'Failed to update link' });
  }
});

// DELETE /api/links/:id - Delete link
router.delete('/:id', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user!.roles.includes('admin');
    
    // Check ownership
    const linkResult = await query('SELECT owner_id FROM short_links WHERE id = $1', [id]);
    if (linkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }
    
    if (!isAdmin && linkResult.rows[0].owner_id !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized to delete this link' });
    }
    
    await query('DELETE FROM short_links WHERE id = $1', [id]);
    
    res.json({ message: 'Link deleted' });
    
  } catch (error) {
    console.error('Delete link error:', error);
    res.status(500).json({ error: 'Failed to delete link' });
  }
});

// DELETE /api/links/bulk - Bulk delete
router.post('/bulk-delete', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'ids array required' });
    }
    
    const isAdmin = req.user!.roles.includes('admin');
    
    if (isAdmin) {
      await query('DELETE FROM short_links WHERE id = ANY($1)', [ids]);
    } else {
      await query(
        'DELETE FROM short_links WHERE id = ANY($1) AND owner_id = $2',
        [ids, req.user!.id]
      );
    }
    
    res.json({ message: 'Links deleted' });
    
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Failed to delete links' });
  }
});

export { router as linksRouter };
