import { lazy, Suspense, useEffect, useState } from "react";
import { SignIn } from "./components/SignIn";
import {
  type AccountIdentity,
  backend,
  verifiedGoogleSession,
} from "./data/backend";

const Journal = lazy(() => import("./Journal"));
export default function App() {
  const [user, setUser] = useState<AccountIdentity | null>(null),
    [checking, setChecking] = useState(!!backend),
    [error, setError] = useState(
      () =>
        new URLSearchParams(location.search).get("error_description") ??
        new URLSearchParams(location.hash.slice(1)).get("error_description") ??
        "",
    );
  useEffect(() => {
    const api = backend;
    if (!api) return;
    let generation = 0,
      expires: ReturnType<typeof setTimeout> | undefined;
    const {
      data: { subscription },
    } = api.auth.onAuthStateChange((_event, session) => {
      const attempt = ++generation;
      clearTimeout(expires);
      if (!session) {
        setUser(null);
        setChecking(false);
        return;
      }
      setUser((current) => (current?.id === session.user.id ? current : null));
      void verifiedGoogleSession(session.access_token)
        .then((verified) => {
          if (attempt !== generation) return;
          setUser(verified?.user ?? null);
          setChecking(false);
          setError("");
          if (verified)
            expires = setTimeout(
              () => {
                setUser(null);
                setError("Reconnect to renew your Google session.");
              },
              Math.max(0, verified.expires * 1000 - Date.now()),
            );
        })
        .catch(() => {
          if (attempt === generation) {
            setUser(null);
            setChecking(false);
            setError(
              "Could not verify your Google session. Reconnect and sign in again.",
            );
          }
        });
    });
    return () => {
      generation++;
      clearTimeout(expires);
      subscription.unsubscribe();
    };
  }, []);
  if (!user) return <SignIn checking={checking} error={error} />;
  return (
    <Suspense fallback={<SignIn checking error="" />}>
      <Journal key={user.id} user={user} />
    </Suspense>
  );
}
