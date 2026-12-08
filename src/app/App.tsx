import React from "react";
import { DevAuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { SupabaseAuthProvider } from "@/lib/auth/SupabaseAuthProvider";
import { stores } from "@/lib/stores";
import { arrivedViaAuthLink, arrivedViaSetPasswordLink, AUTH_LINK_TYPE, AuthPage, SetPasswordGate } from "./components/auth/AuthPage";
import { AccountSetupGate } from "./components/auth/AccountSetup";
import { PeopleAdmin } from "./components/admin/PeopleAdmin";
import { BrandProvider, useBrand } from "@/lib/brand/BrandContext";
import { RouterProvider, useRouter } from "./router";
import { AppShell } from "./components/AppShell";
import { ErrorState } from "./components/ErrorState";
import { Portal } from "./components/Portal";
import { TemplateUsePage } from "./components/TemplateUsePage";
import { OnboardingWizard } from "./components/onboarding/OnboardingWizard";
import { AdminTemplates } from "./components/admin/AdminTemplates";
import { TemplateBuilder } from "./components/builder/TemplateBuilder";
import { BrandStudio } from "./components/admin/BrandStudio";
import { Dashboard } from "./components/admin/Dashboard";
import { SettingsAdmin } from "./components/admin/SettingsAdmin";
import { PublicApp } from "./components/public/PublicApp";
import { PortalAccess } from "./components/admin/PortalAccess";
import { SubmissionsScreen } from "./components/admin/SubmissionBoard";
import { SubmissionDetail } from "./components/admin/SubmissionDetail";
import { FormRecords } from "./components/admin/FormRecords";
import { FormRecordDetail } from "./components/admin/FormRecordDetail";
import { HallOfFameErrorBoundary } from "./components/hallOfFame/HallOfFameErrorBoundary";
import { HallOfFameSkeleton } from "./components/hallOfFame/HallOfFameSkeleton";

// Split out of the main bundle: the portal and admin never load the Hall of
// Fame pages' code or template artwork.
const HallOfFameApp = React.lazy(() => import("./components/hallOfFame/HallOfFameApp"));

function Screen() {
  const { loading, error, retry, company, role, user, backend, refreshProfile } = useAuth();
  const brand = useBrand();
  const { route } = useRouter();
  // Invite/recovery links sign the user in on arrival; the password gets
  // set on this side of the auth boundary, once, before the app proper.
  const [passwordPending, setPasswordPending] = React.useState(arrivedViaSetPasswordLink);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
        <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>Loading…</p>
      </div>
    );
  }

  // A failed identity/membership load is an ERROR — never treat it as
  // "signed out" or "no company" (both would point the user at the wrong fix).
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
        <ErrorState
          title="We couldn't load your account."
          detail="Check your connection and try again."
          onRetry={retry}
        />
      </div>
    );
  }

  // Real auth: no session → sign in / sign up.
  if (backend === "supabase" && !user) {
    return <AuthPage />;
  }
  if (backend === "supabase" && user && passwordPending) {
    const done = () => {
      void refreshProfile?.();
      setPasswordPending(false);
    };
    // Invites are new accounts: full setup (who you are + password).
    // Recovery is an existing account: just the password.
    return AUTH_LINK_TYPE === "invite" ? (
      <AccountSetupGate userId={user.id} email={user.email} onDone={done} />
    ) : (
      <SetPasswordGate email={user.email} onDone={done} />
    );
  }

  // Same rule for the brand kit: don't render brand-aware screens against a
  // kit that failed to load.
  if (!brand.loading && brand.error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
        <ErrorState
          title="We couldn't load your brand."
          detail="Check your connection and try again."
          onRetry={brand.retry}
        />
      </div>
    );
  }

  // No company for this identity. Under real auth this is invite-only —
  // there is no self-service company creation (see migration 0018); the
  // dev backend keeps the onboarding wizard for local work.
  if (!company) {
    return backend === "supabase" ? <NoMembership /> : <OnboardingWizard firstRun />;
  }
  if (route.name === "onboarding") {
    return backend === "supabase" ? <Portal /> : <OnboardingWizard firstRun={false} />;
  }

  const adminOnly = (node: React.ReactNode) =>
    role === "admin" ? node : <Portal />;

  return (
    <AppShell>
      {route.name === "portal" && (role === "admin" ? <AdminHome /> : <Portal />)}
      {route.name === "publishedTemplates" && <Portal />}
      {route.name === "template" && <TemplateUsePage templateId={route.templateId} />}
      {route.name === "adminTemplates" && adminOnly(<AdminTemplates />)}
      {route.name === "builder" && adminOnly(<TemplateBuilder templateId={route.templateId} />)}
      {route.name === "brandStudio" && adminOnly(<BrandStudio />)}
      {route.name === "dashboard" && adminOnly(<Dashboard />)}
      {route.name === "people" && adminOnly(<PeopleAdmin />)}
      {route.name === "settings" && adminOnly(<SettingsAdmin />)}
      {route.name === "portalAccess" && adminOnly(<PortalAccess />)}
      {route.name === "submissions" && adminOnly(<SubmissionsScreen />)}
      {route.name === "submissionDetail" && adminOnly(<SubmissionDetail submissionId={route.submissionId} />)}
      {route.name === "records" && adminOnly(<FormRecords />)}
      {route.name === "recordDetail" && adminOnly(<FormRecordDetail submissionId={route.submissionId} />)}
    </AppShell>
  );
}

/** The admin home is the Submissions page. /admin swaps its address for
 * /submissions in place (no new history entry), so Back doesn't bounce off
 * it and the Submissions nav item lights up. */
function AdminHome() {
  const { navigate } = useRouter();
  React.useLayoutEffect(() => {
    window.history.replaceState(null, "", "/submissions");
    navigate({ name: "submissions" });
  }, [navigate]);
  return <SubmissionsScreen />;
}

/** Signed in, but no company membership. Invite-only: the account was
 * created by an invite that hasn't landed, or someone signed in with the
 * wrong address. */
function NoMembership() {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "var(--linen)" }}>
      <div className="text-center space-y-3" style={{ maxWidth: 380 }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}>No workspace access yet</p>
        <p style={{ fontSize: 13, color: "var(--fg-3)", lineHeight: 1.6 }}>
          {user?.email ? <b style={{ color: "var(--fg-2)" }}>{user.email}</b> : "This account"} isn't a
          member of a company on this portal. Ask an admin to send you an
          invite from the People page, then sign in again.
        </p>
        {signOut && (
          <button className="sp-btn sp-btn-ghost" onClick={() => void signOut()}>Sign out</button>
        )}
      </div>
    </div>
  );
}

/** Branches BEFORE the auth provider mounts: a public route must never
 * trigger a session lookup (a failed one would render the sign-in page). */
function RootSwitch() {
  const { route } = useRouter();
  // Hall of Fame graphics: fully client-side, no backend calls, no tokens.
  // Branches ahead of the public portal and the auth providers so visiting it
  // never triggers a portal fetch or a session lookup.
  if (route.name === "hallOfFame" || route.name === "hallOfFameTemplate") {
    return (
      <HallOfFameErrorBoundary>
        <React.Suspense fallback={<HallOfFameSkeleton view={route.name === "hallOfFame" ? "library" : "fill"} />}>
          <HallOfFameApp />
        </React.Suspense>
      </HallOfFameErrorBoundary>
    );
  }
  // Invite/recovery email links redirect to the Site URL — the public
  // root. They carry a session and need the set-password gate, so they
  // always belong to the signed-in tree, never the anonymous one.
  const isPublicRoute =
    route.name === "publicPortal" ||
    route.name === "publicLibrary" ||
    route.name === "publicSubmit" ||
    route.name === "publicTemplate" ||
    route.name === "publicHome" ||
    route.name === "publicHomeLibrary" ||
    route.name === "publicHomeSubmit" ||
    route.name === "publicHomeTemplate";
  if (isPublicRoute && !arrivedViaAuthLink) {
    return <PublicApp />;
  }
  // Mount-time guard (one of three): never run the no-auth dev backend in
  // a production bundle.
  if (import.meta.env.PROD && stores.backend !== "supabase") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "var(--linen)" }}>
        <p style={{ fontSize: 14, color: "var(--danger)" }}>
          This deployment is missing its backend configuration. Contact the administrator.
        </p>
      </div>
    );
  }
  const AuthProvider = stores.backend === "supabase" ? SupabaseAuthProvider : DevAuthProvider;
  return (
    <AuthProvider>
      <BrandProvider>
        <Screen />
      </BrandProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <RootSwitch />
    </RouterProvider>
  );
}
