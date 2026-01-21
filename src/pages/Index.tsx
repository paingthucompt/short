import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExternalLink, Settings, Zap, LogIn, LogOut, ArrowRight, Shield, Link2, Copy, Check, AlertCircle, Loader2, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { BrandLogo, BrandLogoIcon } from "@/components/BrandLogo";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import Footer from "@/components/Footer";

const Index = () => {
  const { user, isAdmin, isClient, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Public link creator state
  const [url, setUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ code: string; shortUrl: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmedUrl = url.trim();

    if (!trimmedUrl) {
      setError("Please enter a URL");
      return;
    }

    // Basic URL validation
    try {
      const parsed = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setError("URL must start with http:// or https://");
        return;
      }
    } catch {
      setError("Please enter a valid URL");
      return;
    }

    setCreating(true);

    try {
      const { data, error: apiError } = await api.createPublicLink(trimmedUrl);

      if (apiError) {
        console.error("API error:", apiError);
        setError(apiError.message || "Failed to create link. Please try again.");
        setCreating(false);
        return;
      }

      if (!data) {
        setError("Failed to create link. Please try again.");
        setCreating(false);
        return;
      }

      const shortUrl = `${window.location.origin}/${data.code}`;
      setResult({ code: data.code, shortUrl });
      setUrl("");
      
      toast({
        title: "✓ Link Created!",
        description: `Your short link is ready: /${data.code}`,
      });
    } catch (err) {
      console.error("Create error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      toast({
        title: "✓ Copied!",
        description: result.shortUrl,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Copy failed",
        description: "Please copy the URL manually",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="w-full px-3 sm:px-5 lg:px-8 xl:px-10 py-3 sm:py-4 flex items-center justify-between">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo size="sm" />
          </Link>
          
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-muted-foreground hidden sm:inline">
                  {user.email}
                </span>
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to="/login">
                  <LogIn className="h-4 w-4 mr-2" />
                  Login
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 w-full px-3 sm:px-5 lg:px-8 xl:px-10 py-8 sm:py-12 lg:py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center space-y-6 mb-8 sm:mb-12">
            <div className="flex justify-center mb-6 sm:mb-8">
              <BrandLogo size="lg" />
            </div>
            
            <Badge variant="secondary" className="text-sm px-4 py-1 bg-primary/10 text-primary border-primary/20">
              <Shield className="h-3 w-3 mr-1" />
              Self-Hosted
            </Badge>
            
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground tracking-tight">
              PaingThu Links
            </h1>
            
            <p className="text-lg sm:text-xl text-muted-foreground max-w-md mx-auto">
              Fast & Secure URL Shortener
            </p>
          </div>

          {/* Public URL Shortener Form */}
          <div className="bg-card border rounded-2xl p-4 sm:p-6 lg:p-8 shadow-sm mb-8 sm:mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Link2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Shorten a URL</h2>
              <p className="text-sm text-muted-foreground">No account needed</p>
            </div>
          </div>

          <form onSubmit={handleCreateLink} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="url"
                placeholder="https://example.com/your-long-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1 h-12 text-base"
                disabled={creating}
                aria-label="URL to shorten"
              />
              <Button 
                type="submit" 
                disabled={creating}
                size="lg"
                className="gradient-primary text-white border-0 h-12 px-6 whitespace-nowrap"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Zap className="h-5 w-5 mr-2" />
                    Shorten URL
                  </>
                )}
              </Button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2 text-destructive bg-destructive/10 px-4 py-3 rounded-lg" role="alert">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Success Result */}
            {result && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                <p className="text-sm font-medium text-primary">Your short link is ready!</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 font-mono text-sm sm:text-base bg-background px-3 py-2 rounded-lg border truncate">
                    {result.shortUrl}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                    className="shrink-0 h-10 w-10"
                    aria-label="Copy short URL"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    asChild
                    className="shrink-0 h-10 w-10"
                  >
                    <a href={`/${result.code}`} target="_blank" rel="noopener noreferrer" aria-label="Test short link">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Note: Public links cannot be edited or deleted later.
                </p>
              </div>
            )}
          </form>
        </div>

          {/* User CTA */}
          {user && isAdmin && (
            <div className="text-center mb-8 sm:mb-12">
              <Button asChild size="lg" className="gradient-primary text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
                <Link to="/admin">
                  <Settings className="mr-2 h-5 w-5" />
                  Go to Admin Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          )}

          {user && isClient && !isAdmin && (
            <div className="text-center mb-8 sm:mb-12">
              <Button asChild size="lg" className="gradient-primary text-white border-0 shadow-lg hover:shadow-xl transition-shadow">
                <Link to="/dashboard">
                  <LayoutDashboard className="mr-2 h-5 w-5" />
                  Go to My Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          )}

          {!user && (
            <div className="text-center mb-8 sm:mb-12">
              <p className="text-sm text-muted-foreground mb-3">
                Want to manage, edit, or delete your links?
              </p>
              <Button asChild variant="outline" size="lg">
                <Link to="/login">
                  <LogIn className="mr-2 h-5 w-5" />
                  Login for Full Access
                </Link>
              </Button>
            </div>
          )}

          {/* Info Cards */}
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
            <div className="bg-card border rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-accent" />
                </div>
                <h2 className="text-lg font-semibold text-foreground">Test Redirects</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Try out these sample short links to see redirects in action.
              </p>
              <div className="space-y-3">
                {[
                  { code: "fb1", label: "Facebook" },
                  { code: "yt1", label: "YouTube" },
                ].map((link) => (
                  <div
                    key={link.code}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <code className="font-mono text-sm font-medium text-foreground bg-background px-2 py-1 rounded border">
                        /{link.code}
                      </code>
                      <span className="text-sm text-muted-foreground">{link.label}</span>
                    </div>
                    <a
                      href={`/${link.code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-primary-dark flex items-center gap-1 text-sm font-medium transition-colors"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* How It Works Card */}
            <div className="bg-card border rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <BrandLogoIcon size="md" />
                <h2 className="text-lg font-semibold text-foreground">How Routing Works</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Your short links support multiple URL formats for flexibility.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <Badge className="shrink-0 mt-0.5 bg-primary text-primary-foreground">Primary</Badge>
                  <div>
                    <code className="font-mono text-sm font-medium text-foreground">/:code</code>
                    <p className="text-xs text-muted-foreground mt-1">Clean short URL (recommended)</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <Badge variant="secondary" className="shrink-0 mt-0.5">Legacy</Badge>
                  <div>
                    <code className="font-mono text-sm font-medium text-foreground">/r/:code</code>
                    <p className="text-xs text-muted-foreground mt-1">Alternative path (still works)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
