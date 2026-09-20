import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  login as apiLogin,
  adminLogin as apiAdminLogin,
  register as apiRegister,
  googleLoginStatus,
  redirectToGoogleAuthorize,
} from "@/api";
import { useAuth } from "@/auth";
import { useLoading } from "@/hooks/useLoading";

// Render free tier can be asleep: the status request just hangs while the
// server wakes (~30 s). Retry a few times instead of failing fast, so the
// click survives a cold start.
const GOOGLE_STATUS_ATTEMPTS = 3;
const GOOGLE_STATUS_RETRY_MS = 1500;

const GOOGLE_NOT_CONFIGURED_MSG =
  "Google login is not configured on the server. Use email and password.";
const GOOGLE_UNREACHABLE_MSG =
  "Server is not responding. It may be waking up — try again in a moment.";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminSecret, setAdminSecret] = useState("");
  const [googleErrorLocal, setGoogleErrorLocal] = useState<string | null>(null);
  const [googleChecking, setGoogleChecking] = useState(false);
  const { isLoading, isSlow, error, execute } = useLoading();
  const { handleLogin } = useAuth();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    execute(async () => {
      const { access_token } = isAdmin
        ? await apiAdminLogin(adminSecret)
        : await apiLogin(email, password);
      await handleLogin(access_token);
    }).catch(() => {});
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {!isAdmin && (
        <>
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </>
      )}
      {isAdmin && (
        <div>
          <Label htmlFor="admin-secret">Admin Secret</Label>
          <Input
            id="admin-secret"
            type="password"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
            required
          />
        </div>
      )}
      <div className="flex items-center gap-2">
        <Checkbox
          id="admin-toggle"
          checked={isAdmin}
          onCheckedChange={(v) => setIsAdmin(v === true)}
        />
        <Label htmlFor="admin-toggle">Login as Admin</Label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Logging in...
          </span>
        ) : (
          "Login"
        )}
      </Button>
      {googleErrorLocal && (
        <p className="text-sm text-destructive">{googleErrorLocal}</p>
      )}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isLoading || googleChecking}
        onClick={async () => {
          setGoogleErrorLocal(null);
          setGoogleChecking(true);
          try {
            for (let attempt = 1; attempt <= GOOGLE_STATUS_ATTEMPTS; attempt++) {
              try {
                const status = await googleLoginStatus();
                if (status.enabled) {
                  redirectToGoogleAuthorize();
                  return;
                }
                setGoogleErrorLocal(GOOGLE_NOT_CONFIGURED_MSG);
                return;
              } catch {
                if (attempt < GOOGLE_STATUS_ATTEMPTS) {
                  await new Promise((resolve) =>
                    setTimeout(resolve, GOOGLE_STATUS_RETRY_MS),
                  );
                }
              }
            }
            setGoogleErrorLocal(GOOGLE_UNREACHABLE_MSG);
          } finally {
            setGoogleChecking(false);
          }
        }}
      >
        {googleChecking ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Checking server…
          </span>
        ) : (
          <>
            <img src="/google.webp" alt="" width={18} height={18} />
            Continue with Google
          </>
        )}
      </Button>
      {isSlow && (
        <p className="text-sm text-muted-foreground text-center">
          Serwer się budzi, może to chwilę potrwać...
        </p>
      )}
    </form>
  );
}

function RegisterForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"parent" | "child">("parent");
  const { isLoading, isSlow, error, execute } = useLoading();
  const { handleLogin } = useAuth();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    execute(async () => {
      await apiRegister(email, password, role);
      const { access_token } = await apiLogin(email, password);
      await handleLogin(access_token);
    }).catch(() => {});
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <Label htmlFor="register-email">Email</Label>
        <Input
          id="register-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="register-password">Password</Label>
        <Input
          id="register-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="register-role">Role</Label>
        <select
          id="register-role"
          value={role}
          onChange={(e) => setRole(e.target.value as "parent" | "child")}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
        >
          <option value="parent">Parent</option>
          <option value="child">Child</option>
        </select>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Registering...
          </span>
        ) : (
          "Register"
        )}
      </Button>
      {isSlow && (
        <p className="text-sm text-muted-foreground text-center">
          Serwer się budzi, może to chwilę potrwać...
        </p>
      )}
    </form>
  );
}

export default function AuthModal() {
  const [googleError] = useState(
    () => new URLSearchParams(window.location.search).get("google_error"),
  );

  return (
    <Dialog open modal>
      <DialogContent
        showCloseButton={false}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Welcome</DialogTitle>
          <DialogDescription>Sign in to continue</DialogDescription>
        </DialogHeader>
        {googleError && (
          <p className="text-sm text-destructive">
            Google sign-in failed ({googleError}). Try again or use email and
            password.
          </p>
        )}
        <Tabs defaultValue="login">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <LoginForm />
          </TabsContent>
          <TabsContent value="register">
            <RegisterForm />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
