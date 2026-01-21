import { Router, Response } from 'express';
import { query } from '../db/pool.js';
import { requireAuth, requireClient, AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/analytics/summary - Overall stats
router.get('/summary', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.user!.roles.includes('admin');
    
    let totalLinks, totalClicks, linksToday;
    
    if (isAdmin) {
      const linksResult = await query('SELECT COUNT(*) as count FROM short_links');
      const clicksResult = await query('SELECT COALESCE(SUM(click_count), 0) as total FROM short_links');
      const todayResult = await query(
        "SELECT COUNT(*) as count FROM short_links WHERE created_at >= CURRENT_DATE"
      );
      
      totalLinks = parseInt(linksResult.rows[0].count);
      totalClicks = parseInt(clicksResult.rows[0].total);
      linksToday = parseInt(todayResult.rows[0].count);
    } else {
      const linksResult = await query(
        'SELECT COUNT(*) as count FROM short_links WHERE owner_id = $1',
        [req.user!.id]
      );
      const clicksResult = await query(
        'SELECT COALESCE(SUM(click_count), 0) as total FROM short_links WHERE owner_id = $1',
        [req.user!.id]
      );
      const todayResult = await query(
        "SELECT COUNT(*) as count FROM short_links WHERE owner_id = $1 AND created_at >= CURRENT_DATE",
        [req.user!.id]
      );
      
      totalLinks = parseInt(linksResult.rows[0].count);
      totalClicks = parseInt(clicksResult.rows[0].total);
      linksToday = parseInt(todayResult.rows[0].count);
    }
    
    res.json({
      totalLinks,
      totalClicks,
      linksToday,
    });
    
  } catch (error) {
    console.error('Analytics summary error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

// GET /api/analytics/daily - Daily click stats (last 7 days)
router.get('/daily', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.user!.roles.includes('admin');
    const days = parseInt(req.query.days as string) || 7;
    
    let result;
    if (isAdmin) {
      result = await query(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as clicks
        FROM click_events
        WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `);
    } else {
      result = await query(`
        SELECT 
          DATE(ce.created_at) as date,
          COUNT(*) as clicks
        FROM click_events ce
        JOIN short_links sl ON ce.link_id = sl.id
        WHERE sl.owner_id = $1 
          AND ce.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE(ce.created_at)
        ORDER BY date DESC
      `, [req.user!.id]);
    }
    
    res.json({ daily: result.rows });
    
  } catch (error) {
    console.error('Daily analytics error:', error);
    res.status(500).json({ error: 'Failed to get daily analytics' });
  }
});

// GET /api/analytics/top-links - Top performing links
router.get('/top-links', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.user!.roles.includes('admin');
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    
    let result;
    if (isAdmin) {
      result = await query(`
        SELECT id, code, original_url, click_count, created_at
        FROM short_links
        ORDER BY click_count DESC
        LIMIT $1
      `, [limit]);
    } else {
      result = await query(`
        SELECT id, code, original_url, click_count, created_at
        FROM short_links
        WHERE owner_id = $1
        ORDER BY click_count DESC
        LIMIT $2
      `, [req.user!.id, limit]);
    }
    
    res.json({ topLinks: result.rows });
    
  } catch (error) {
    console.error('Top links error:', error);
    res.status(500).json({ error: 'Failed to get top links' });
  }
});

// GET /api/analytics/link/:id - Detailed analytics for a link
router.get('/link/:id', requireAuth, requireClient, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user!.roles.includes('admin');
    
    // Check ownership
    const linkResult = await query('SELECT * FROM short_links WHERE id = $1', [id]);
    if (linkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }
    
    const link = linkResult.rows[0];
    if (!isAdmin && link.owner_id !== req.user!.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    // Get click events
    const eventsResult = await query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as clicks,
        COUNT(DISTINCT ip_hash) as unique_visitors
      FROM click_events
      WHERE link_id = $1
        AND created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [id]);
    
    // Get referrer breakdown
    const referrersResult = await query(`
      SELECT 
        COALESCE(referrer, 'Direct') as referrer,
        COUNT(*) as count
      FROM click_events
      WHERE link_id = $1
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 10
    `, [id]);
    
    res.json({
      link,
      daily: eventsResult.rows,
      referrers: referrersResult.rows,
    });
    
  } catch (error) {
    console.error('Link analytics error:', error);
    res.status(500).json({ error: 'Failed to get link analytics' });
  }
});

export { router as analyticsRouter };
