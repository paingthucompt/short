import { Link } from "react-router-dom";
import { Link2, BarChart3, Users, Shield } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import Footer from "@/components/Footer";

const About = () => {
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
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">About PaingThu Links</h1>
          
          <div className="space-y-8">
            <section>
              <p className="text-lg text-muted-foreground leading-relaxed">
                PaingThu Links is a fast, secure, and reliable URL shortening service designed to help you create clean, memorable links while gaining valuable insights into your audience.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">What We Do</h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                We transform long, complex URLs into short, shareable links. Every shortened link comes with built-in analytics, giving you visibility into how your content performs across the web.
              </p>
              
              <div className="grid gap-6 md:grid-cols-2">
                <div className="p-5 rounded-lg border border-border bg-card">
                  <Link2 className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-2">URL Shortening</h3>
                  <p className="text-sm text-muted-foreground">
                    Create clean, professional short links that are easy to share and remember.
                  </p>
                </div>
                
                <div className="p-5 rounded-lg border border-border bg-card">
                  <BarChart3 className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-2">Analytics & Insights</h3>
                  <p className="text-sm text-muted-foreground">
                    Track clicks, referrers, and engagement patterns for every link you create.
                  </p>
                </div>
                
                <div className="p-5 rounded-lg border border-border bg-card">
                  <Users className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-2">Client Management</h3>
                  <p className="text-sm text-muted-foreground">
                    Manage multiple clients and their links from a single, intuitive dashboard.
                  </p>
                </div>
                
                <div className="p-5 rounded-lg border border-border bg-card">
                  <Shield className="h-8 w-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-2">Privacy First</h3>
                  <p className="text-sm text-muted-foreground">
                    We hash IP addresses and never store personally identifiable visitor data.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Who We Serve</h2>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">•</span>
                  <span><strong className="text-foreground">Content Creators:</strong> Track engagement on shared links across social media platforms.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">•</span>
                  <span><strong className="text-foreground">Businesses:</strong> Create branded short links for marketing campaigns and measure results.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">•</span>
                  <span><strong className="text-foreground">Agencies:</strong> Manage client links and analytics from a centralized dashboard.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">•</span>
                  <span><strong className="text-foreground">Developers:</strong> Integrate link shortening into your applications and workflows.</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                We believe link sharing should be simple, fast, and insightful. Our mission is to provide a reliable URL shortening service that respects user privacy while delivering actionable analytics to help you understand your audience better.
              </p>
            </section>

            <section className="p-6 rounded-lg bg-muted/50 border border-border">
              <h2 className="text-xl font-semibold text-foreground mb-3">Important Disclaimer</h2>
              <p className="text-muted-foreground leading-relaxed">
                Users are responsible for the links they create. PaingThu Links does not host, control, or endorse the content of destination websites. We reserve the right to remove links that violate our{" "}
                <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Get Started</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Ready to start shortening links? Create your first short link on our{" "}
                <Link to="/" className="text-primary hover:underline">homepage</Link>{" "}
                or <Link to="/login" className="text-primary hover:underline">log in</Link> to access your dashboard.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
