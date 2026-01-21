import { query } from './pool.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

async function seed() {
  console.log('🌱 Seeding database...');
  
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123';
  
  try {
    // Check if admin already exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [adminEmail]);
    
    if (existing.rows.length > 0) {
      console.log('⚠️  Admin user already exists, skipping seed.');
      process.exit(0);
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    
    // Create admin user
    const userResult = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [adminEmail, passwordHash]
    );
    
    const userId = userResult.rows[0].id;
    
    // Assign admin role
    await query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [userId, 'admin']
    );
    
    // Create sample links
    await query(`
      INSERT INTO short_links (code, original_url, owner_id) VALUES
      ('fb1', 'https://facebook.com', $1),
      ('yt1', 'https://youtube.com', $1),
      ('gh1', 'https://github.com', $1)
    `, [userId]);
    
    console.log('✅ Database seeded successfully!');
    console.log(`   Admin email: ${adminEmail}`);
    console.log(`   Admin password: ${adminPassword}`);
    console.log('   ⚠️  Change the password after first login!');
    
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

seed();
