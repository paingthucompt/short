# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | :white_check_mark: |

## Security Measures

### Data Protection

- **IP Addresses**: Never stored raw. All IPs are hashed using SHA-256 with a secret salt before storage.
- **Passwords**: Handled by Supabase Auth with bcrypt hashing.
- **Database**: Row-Level Security (RLS) policies protect all user data.

### Access Control

- **Role-Based Access**: Admins, Clients, and public users have different permissions.
- **JWT Verification**: All protected endpoints verify JWT tokens.
- **Rate Limiting**: Edge functions limit requests to 100/min per IP.

### Input Validation

- **URL Validation**: All URLs are validated before shortening.
- **Code Format**: Short codes are restricted to alphanumeric characters, underscores, and hyphens (max 50 chars).
- **SQL Injection**: Prevented by using Supabase client methods (no raw SQL).

## Reporting a Vulnerability

If you discover a security vulnerability, please:

1. **DO NOT** create a public GitHub issue
2. Email details to: `security@paingthu.com` (replace with your actual email)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

### What to Expect

- **Acknowledgment**: Within 48 hours
- **Initial Assessment**: Within 5 business days
- **Resolution Timeline**: Depends on severity
  - Critical: 24-48 hours
  - High: 1 week
  - Medium: 2 weeks
  - Low: Next release cycle

### Responsible Disclosure

- We ask that you give us reasonable time to fix issues before public disclosure
- We will credit you (if desired) in our security acknowledgments
- We do not currently offer a bug bounty program

## Security Best Practices for Self-Hosting

1. **Never commit secrets** to version control
2. **Use HTTPS** in production
3. **Keep dependencies updated**: `npm audit fix`
4. **Set strong passwords** for database and admin accounts
5. **Enable 2FA** on Supabase/hosting accounts
6. **Regularly backup** your database
7. **Monitor logs** for suspicious activity

## Known Security Considerations

- Public link creation is rate-limited but anonymous
- Short codes are guessable (use longer codes for sensitive links)
- Analytics data is stored indefinitely (consider data retention policies)

---

Thank you for helping keep PaingThu Links secure!
