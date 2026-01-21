import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import Footer from "@/components/Footer";

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container-responsive py-4 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link to="/login" className="text-sm text-primary hover:underline">
            Login
          </Link>
        </div>
      </header>

      <main className="flex-1 container-responsive py-8 md:py-12">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: January 2026</p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">1. Introduction</h2>
              <p className="text-muted-foreground leading-relaxed">
                PaingThu Links ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our URL shortening service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">2. Information We Collect</h2>
              <p className="text-muted-foreground leading-relaxed mb-3">We collect the following types of information:</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li><strong>URLs:</strong> The original URLs you submit for shortening</li>
                <li><strong>Click Analytics:</strong> Anonymous click data including timestamps, referrer information, and user agent strings</li>
                <li><strong>IP Hash:</strong> A one-way cryptographic hash of visitor IP addresses for analytics purposes (we do not store raw IP addresses)</li>
                <li><strong>Account Information:</strong> Email address and authentication data if you create an account</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">3. Cookies and Third-Party Services</h2>
              <p className="text-muted-foreground leading-relaxed mb-3">We use cookies and similar technologies to:</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li>Maintain your session and authentication state</li>
                <li>Analyze website traffic and usage patterns</li>
                <li>Improve our services and user experience</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                We may use third-party services including Google Analytics and Google AdSense, which have their own privacy policies governing the use of your information.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">4. How We Use Your Information</h2>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li>To provide and maintain our URL shortening service</li>
                <li>To generate analytics and statistics for your shortened links</li>
                <li>To detect and prevent abuse, spam, and malicious activity</li>
                <li>To communicate with you about service updates</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">5. User-Generated Content</h2>
              <p className="text-muted-foreground leading-relaxed">
                PaingThu Links allows users to create shortened links to external websites. We do not control and are not responsible for the content, privacy policies, or practices of third-party websites linked through our service. Users are solely responsible for the URLs they shorten and share.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">6. Data Security</h2>
              <p className="text-muted-foreground leading-relaxed">
                We implement appropriate technical and organizational security measures to protect your information. However, no method of transmission over the Internet is 100% secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">7. Your Rights (GDPR)</h2>
              <p className="text-muted-foreground leading-relaxed mb-3">If you are located in the European Economic Area, you have the right to:</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li>Access, correct, or delete your personal data</li>
                <li>Object to or restrict the processing of your data</li>
                <li>Data portability</li>
                <li>Withdraw consent at any time</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                To exercise these rights, please contact us at the email provided below.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">8. Data Retention</h2>
              <p className="text-muted-foreground leading-relaxed">
                We retain your information for as long as your account is active or as needed to provide you services. Analytics data may be retained in anonymized form for statistical purposes.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">9. Changes to This Policy</h2>
              <p className="text-muted-foreground leading-relaxed">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">10. Contact Us</h2>
              <p className="text-muted-foreground leading-relaxed">
                If you have questions about this Privacy Policy, please contact us at:{" "}
                <a href="mailto:support@paingthu.com" className="text-primary hover:underline">
                  support@paingthu.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Privacy;
