# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-01-20

### Added
- Initial release of PaingThu Links
- URL shortening with custom codes
- Click analytics with daily trends
- Role-based access control (Admin, Client)
- Public link creation without account
- Admin dashboard with full CRUD
- Client dashboard with own links
- Privacy-first IP hashing
- GDPR-compliant cookie consent banner
- Static pages: Privacy Policy, Terms of Service, About, Contact
- Responsive design for all screen sizes
- Docker deployment support
- VPS self-hosting documentation

### Security
- Row-Level Security (RLS) on all tables
- IP address hashing (never stored raw)
- Rate limiting on edge functions (100 req/min per IP)
- Code format validation (alphanumeric, max 50 chars)
- JWT verification in protected endpoints

### Infrastructure
- Supabase Edge Functions for backend logic
- PostgreSQL database with optimized indexes
- Lovable Cloud integration
- Docker Compose for self-hosting

---

## Version History

- **1.0.0** - Initial public release
