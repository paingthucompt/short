import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Schemas
const inviteSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(6).max(100),
  role: z.enum(['client', 'admin']).default('client'),
});

const updateRoleSchema = z.object({
  role: z.enum(['client', 'admin', 'user']),
});

// GET /api/clients - List all clients (admin only)
router.get('/', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        u.id,
        u.email,
        u.created_at,
        ARRAY_AGG(ur.role) as roles
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      GROUP BY u.id, u.email, u.created_at
      ORDER BY u.created_at DESC
    `);
    
    res.json({ clients: result.rows });
    
  } catch (error) {
    console.error('List clients error:', error);
    res.status(500).json({ error: 'Failed to list clients' });
  }
});

// POST /api/clients/invite - Invite/create a client (admin only)
router.post('/invite', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, role } = inviteSchema.parse(req.body);
    
    // Check if user exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);
    
    // Create user
    const userResult = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email, passwordHash]
    );
    
    const userId = userResult.rows[0].id;
    
    // Assign role
    await query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [userId, role]
    );
    
    res.status(201).json({
      message: 'Client created successfully',
      client: {
        id: userId,
        email,
        role,
      },
    });
    
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Invite client error:', error);
    res.status(500).json({ error: 'Failed to invite client' });
  }
});

// PUT /api/clients/:id/role - Update client role (admin only)
router.put('/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = updateRoleSchema.parse(req.body);
    
    // Check user exists
    const userResult = await query('SELECT id FROM users WHERE id = $1', [id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Prevent self-demotion for last admin
    if (id === req.user!.id && role !== 'admin') {
      const adminCount = await query(
        "SELECT COUNT(*) FROM user_roles WHERE role = 'admin'"
      );
      if (parseInt(adminCount.rows[0].count) <= 1) {
        return res.status(400).json({ error: 'Cannot remove the last admin' });
      }
    }
    
    // Remove existing roles and add new one
    await query('DELETE FROM user_roles WHERE user_id = $1', [id]);
    await query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [id, role]
    );
    
    res.json({ message: 'Role updated successfully' });
    
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Update role error:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

// DELETE /api/clients/:id - Delete client (admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    
    // Prevent self-deletion
    if (id === req.user!.id) {
      return res.status(400).json({ error: 'Cannot delete yourself' });
    }
    
    // Delete user (cascades to roles and refresh tokens)
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'Client deleted successfully' });
    
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ error: 'Failed to delete client' });
  }
});

export { router as clientsRouter };
