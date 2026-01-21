import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import Footer from "@/components/Footer";

const Terms = () => {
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
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: January 2026</p>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8">
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                By accessing or using PaingThu Links ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">2. Description of Service</h2>
              <p className="text-muted-foreground leading-relaxed">
                PaingThu Links provides a URL shortening service that allows users to create shortened links and track basic analytics. The Service is provided for legitimate business and personal use.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">3. Acceptable Use Policy</h2>
              <p className="text-muted-foreground leading-relaxed mb-3">You agree NOT to use the Service to create links that:</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
                <li>Contain or distribute malware, viruses, or malicious code</li>
                <li>Promote illegal activities or violate any laws</li>
                <li>Contain adult, pornographic, or sexually explicit content</li>
                <li>Facilitate phishing, scams, or fraudulent schemes</li>
                <li>Infringe on intellectual property rights</li>
                <li>Contain hate speech, harassment, or discriminatory content</li>
                <li>Spam or unsolicited bulk messaging</li>
                <li>Violate the privacy of others</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">4. User Responsibility</h2>
              <p className="text-muted-foreground leading-relaxed">
                You are solely responsible for the URLs you shorten and the content they link to. PaingThu Links does not pre-screen, monitor, or endorse any linked content. You agree to take full responsibility for any legal issues arising from your use of the Service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">5. Account Security</h2>
              <p className="text-muted-foreground leading-relaxed">
                If you create an account, you are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account. Notify us immediately of any unauthorized use.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">6. Right to Modify or Remove</h2>
              <p className="text-muted-foreground leading-relaxed">
                We reserve the right to disable, delete, or modify any shortened link at any time, without notice, for any reason, including but not limited to violations of these Terms. We may also suspend or terminate user accounts that violate our policies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">7. Intellectual Property</h2>
              <p className="text-muted-foreground leading-relaxed">
                The Service, including its design, features, and content (excluding user-generated content), is owned by PaingThu Links and is protected by copyright and other intellectual property laws.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">8. Limitation of Liability</h2>
              <p className="text-muted-foreground leading-relaxed">
                THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND. TO THE FULLEST EXTENT PERMITTED BY LAW, PAINGTHU LINKS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF THE SERVICE.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">9. Indemnification</h2>
              <p className="text-muted-foreground leading-relaxed">
                You agree to indemnify and hold harmless PaingThu Links from any claims, damages, or expenses arising from your use of the Service or violation of these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">10. Service Availability</h2>
              <p className="text-muted-foreground leading-relaxed">
                We strive to maintain high availability but do not guarantee uninterrupted access to the Service. We may modify, suspend, or discontinue the Service at any time without notice.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">11. Changes to Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                We reserve the right to modify these Terms at any time. Continued use of the Service after changes constitutes acceptance of the new Terms.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground mb-3">12. Contact</h2>
              <p className="text-muted-foreground leading-relaxed">
                For questions about these Terms, contact us at:{" "}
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

export default Terms;
