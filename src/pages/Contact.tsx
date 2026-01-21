import { Link } from "react-router-dom";
import { Mail, AlertTriangle, MessageSquare } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import Footer from "@/components/Footer";

const Contact = () => {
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
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">Contact Us</h1>
          <p className="text-lg text-muted-foreground mb-8">
            Have questions, feedback, or need support? We're here to help.
          </p>

          <div className="grid gap-6 md:grid-cols-2 mb-12">
            <div className="p-6 rounded-lg border border-border bg-card">
              <Mail className="h-8 w-8 text-primary mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">General Inquiries</h2>
              <p className="text-muted-foreground mb-4">
                For questions about our service, features, or partnership opportunities.
              </p>
              <a 
                href="mailto:support@paingthu.com" 
                className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
              >
                support@paingthu.com
              </a>
            </div>

            <div className="p-6 rounded-lg border border-border bg-card">
              <MessageSquare className="h-8 w-8 text-primary mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">Technical Support</h2>
              <p className="text-muted-foreground mb-4">
                Need help with your account, links, or experiencing technical issues?
              </p>
              <a 
                href="mailto:support@paingthu.com" 
                className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
              >
                support@paingthu.com
              </a>
            </div>
          </div>

          <div className="p-6 rounded-lg bg-destructive/10 border border-destructive/20">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-6 w-6 text-destructive shrink-0 mt-1" />
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-2">Report Abuse</h2>
                <p className="text-muted-foreground mb-4">
                  Found a link that contains malware, phishing, illegal content, or violates our{" "}
                  <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>? 
                  Please report it immediately.
                </p>
                <p className="text-muted-foreground mb-4">
                  When reporting, please include:
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 mb-4 ml-2">
                  <li>The shortened URL in question</li>
                  <li>A brief description of the issue</li>
                  <li>Any screenshots or evidence (if applicable)</li>
                </ul>
                <a 
                  href="mailto:abuse@paingthu.com?subject=Abuse%20Report" 
                  className="inline-flex items-center gap-2 text-destructive hover:underline font-medium"
                >
                  abuse@paingthu.com
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 p-6 rounded-lg bg-muted/50 border border-border">
            <h2 className="text-xl font-semibold text-foreground mb-3">Response Time</h2>
            <p className="text-muted-foreground">
              We aim to respond to all inquiries within 24-48 hours during business days. 
              Abuse reports are prioritized and typically addressed within 24 hours.
            </p>
          </div>

          <div className="mt-8 text-center">
            <p className="text-muted-foreground">
              Before reaching out, you might find answers in our{" "}
              <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>{" "}
              or{" "}
              <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
