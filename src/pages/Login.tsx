import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, AlertCircle } from "lucide-react";
import { z } from "zod";
import { BrandLogo } from "@/components/BrandLogo";
import Footer from "@/components/Footer";

const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { signIn, signUp, user, isAdmin, isClient, roleLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Show loading spinner while checking user role after login
  if (user && roleLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground text-sm">Checking your account...</p>
      </div>
    );
  }

  // Redirect if already logged in (role check complete)
  if (user && !roleLoading) {
    if (isAdmin) {
      navigate("/admin");
    } else if (isClient) {
      navigate("/dashboard");
    } else {
      // User exists but has no role yet
      navigate("/");
    }
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Validate input
    const result = authSchema.safeParse({ email, password });
    if (!result.success) {
      setError(result.error.errors[0].message);
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password);
        if (error) {
          if (error.message.includes("already registered") || error.message.includes("already exists")) {
            setError("This email is already registered. Please sign in.");
          } else {
            setError(error.message);
          }
        } else {
          toast({
            title: "Account created",
            description: "You can now sign in with your credentials.",
          });
          setIsSignUp(false);
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes("Invalid") || error.message.includes("credentials")) {
            setError("Invalid email or password.");
          } else {
            setError(error.message);
          }
        } else {
          toast({
            title: "Welcome back!",
            description: "You are now logged in.",
          });
          // Don't navigate here - let the useEffect/role check handle redirect
        }
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="w-full px-3 sm:px-5 lg:px-8 xl:px-10 py-3 sm:py-4">
          <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
            <BrandLogo size="sm" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-5 lg:px-8 py-6 sm:py-8">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-foreground">
              {isSignUp ? "Create an Account" : "Welcome Back"}
            </h1>
            <p className="text-muted-foreground">
              {isSignUp ? "Sign up to access the admin panel" : "Sign in to manage your links"}
            </p>
          </div>

          {/* Form */}
          <div className="bg-card border rounded-2xl p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                  required
                  minLength={6}
                />
              </div>
              {error && (
                <div className="flex items-start gap-2 text-destructive bg-destructive/10 px-4 py-3 rounded-lg" role="alert">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}
              <Button 
                type="submit" 
                className="w-full h-11 gradient-primary text-white border-0" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Please wait...
                  </>
                ) : (
                  <>
                    <LogIn className="mr-2 h-4 w-4" />
                    {isSignUp ? "Sign Up" : "Sign In"}
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <button
                type="button"
                className="text-primary hover:text-primary-dark hover:underline transition-colors"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError(null);
                }}
              >
                {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
              </button>
            </div>
          </div>

          {/* Info */}
          <p className="text-center text-xs text-muted-foreground">
            After signing up, an admin must grant you the admin role to access the dashboard.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Login;
