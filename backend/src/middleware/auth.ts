import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../db/pool.js';

export interface AuthUser {
  id: string;
  email: string;
  roles: string[];
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

// Verify JWT and attach user to request
export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    // Get token from header or cookie
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : req.cookies?.token;
    
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; email: string };
    
    // Get user roles
    const rolesResult = await query(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [decoded.userId]
    );
    
    const roles = rolesResult.rows.map(r => r.role);
    
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      roles,
    };
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Require admin role
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.roles.includes('admin')) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Require client role (or admin)
export function requireClient(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.roles.includes('client') && !req.user?.roles.includes('admin')) {
    return res.status(403).json({ error: 'Client access required' });
  }
  next();
}

// Optional auth - doesn't fail if no token
export async function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : req.cookies?.token;
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; email: string };
      
      const rolesResult = await query(
        'SELECT role FROM user_roles WHERE user_id = $1',
        [decoded.userId]
      );
      
      req.user = {
        id: decoded.userId,
        email: decoded.email,
        roles: rolesResult.rows.map(r => r.role),
      };
    }
  } catch {
    // Ignore errors for optional auth
  }
  next();
}
