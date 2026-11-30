import { useState } from "react";
import { backend, errorText, signIn } from "../data/backend";

export function SignIn({
  checking,
  error,
}: {
  checking: boolean;
  error: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function login() {
    setBusy(true);
    setMessage("");
    try {
      await signIn();
    } catch (cause) {
      setMessage(errorText(cause));
      setBusy(false);
    }
  }
  return (
    <main className="signin">
      <section aria-labelledby="felt-title">
        <img src="/felt.svg" alt="" width="52" height="52" />
        <h1 id="felt-title">Felt</h1>
        <p>Sign in to open your mood calendar.</p>
        <button
          className="google-signin"
          type="button"
          disabled={checking || busy || !backend}
          onClick={login}
        >
          <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
            <path
              fill="#4285F4"
              d="M44 24.5c0-1.4-.1-2.8-.4-4.2H24v8h11.2c-.5 2.6-2 4.8-4.2 6.3v5.2h6.8C41.8 36.2 44 30.9 44 24.5Z"
            />
            <path
              fill="#34A853"
              d="M24 45c5.6 0 10.3-1.8 13.8-5.2L31 34.6a12.6 12.6 0 0 1-18.8-6.7h-7v5.4A21 21 0 0 0 24 45Z"
            />
            <path
              fill="#FBBC05"
              d="M12.2 27.9a12.6 12.6 0 0 1 0-7.8v-5.4h-7a21 21 0 0 0 0 18.6Z"
            />
            <path
              fill="#EA4335"
              d="M24 11.4c3.1 0 5.8 1 8 3.1l6-6A20.5 20.5 0 0 0 24 3 21 21 0 0 0 5.2 14.7l7 5.4A12.6 12.6 0 0 1 24 11.4Z"
            />
          </svg>
          {checking
            ? "Checking sign-in…"
            : busy
              ? "Opening Google…"
              : "Continue with Google"}
        </button>
        {(message || error || !backend) && (
          <p role="status">
            {message ||
              error ||
              "Google sign-in is awaiting the hosted journal connection."}
          </p>
        )}
      </section>
    </main>
  );
}
