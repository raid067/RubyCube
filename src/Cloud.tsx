import { useState, useEffect, useRef } from "react";
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  browserSessionPersistence,
  setPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  type User,
  deleteUser,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore/lite";
import { useStudio } from "./store";
import { backupJSON, readBackup } from "./backup";

async function connect() {
  const response = await fetch("/__/firebase/init.json");
  if (!response.ok) throw Error("Hosting configuration unavailable.");
  const config = await response.json();
  if (config.projectId !== "rubycube-studio") throw Error("Wrong project.");
  const app = getApps()[0] || initializeApp(config);
  const auth = getAuth(app);
  await setPersistence(auth, browserSessionPersistence);
  return { auth, db: getFirestore(app) };
}
let pending: ReturnType<typeof connect> | undefined;
export function cloudConnection() {
  pending ??= connect().catch((error) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
function friendly(e: unknown) {
  const code = (e as { code?: string })?.code;
  if (code === "auth/invalid-credential")
    return "Check your email and password.";
  if (code === "auth/email-already-in-use")
    return "Try signing in with this email.";
  if (code === "auth/too-many-requests")
    return "Too many attempts. Please try again later.";
  if (code === "auth/requires-recent-login")
    return "Sign out and sign back in to delete your account.";
  if (code === "permission-denied")
    return "Access denied. Sign in again to use your private backup.";
  if (!code && e instanceof Error && /backup|Export/i.test(e.message))
    return e.message;
  return "Cloud action failed. Check your connection and try again.";
}
export function Cloud() {
  const [service, ready] = useState<Awaited<ReturnType<typeof connect>>>();
  const [user, account] = useState<User | null>(null),
    [busy, wait] = useState(false),
    [message, say] = useState(""),
    [error, warn] = useState("");
  const mail = useRef<HTMLInputElement>(null),
    password = useRef<HTMLInputElement>(null);
  const hosted = [
    "rubycube-studio.web.app",
    "rubycube-studio.firebaseapp.com",
  ].includes(location.hostname);
  useEffect(() => {
    if (!hosted) return;
    let active = true,
      unsub = () => {};
    cloudConnection()
      .then((s) => {
        if (!active) return;
        unsub = onAuthStateChanged(s.auth, (u) => {
          ready(s);
          account(u);
        });
      })
      .catch(() => {
        pending = undefined;
        warn("Cloud unavailable. Reopen Settings to retry.");
      });
    return () => {
      active = false;
      unsub();
    };
  }, [hosted]);
  if (!hosted)
    return (
      <p>
        Cloud backup is available on the{" "}
        <a
          className="underline"
          href="https://rubycube-studio.web.app/#/settings"
        >
          hosted RubyCube app
        </a>
        .
      </p>
    );
  async function action(task: () => Promise<string>) {
    wait(true);
    warn("");
    say("");
    try {
      say(await task());
    } catch (e) {
      warn(friendly(e));
    } finally {
      wait(false);
    }
  }
  async function login(register: boolean) {
    const email = mail.current!.value.trim(),
      secret = password.current!.value;
    if (!mail.current!.reportValidity() || !password.current!.reportValidity())
      return;
    await action(async () => {
      await (
        register ? createUserWithEmailAndPassword : signInWithEmailAndPassword
      )(service!.auth, email, secret);
      return "Signed in. Choose Back up now or Restore to transfer data.";
    });
  }
  const ref = service && user ? doc(service.db, "backups", user.uid) : null;
  return (
    <div className="stack mt-8">
      <h2>Private cloud backup</h2>
      <small>Optional · Singapore</small>
      <div>
        Back up times, notes, confirmed scan, practice and settings to your
        account. Photos, audio and video stay on your device. Changes are local
        until you press Back up now.
      </div>
      {!service && !error && <span>Connecting…</span>}
      {service && (
        <fieldset disabled={busy} className="stack min-w-0">
          {user && ref ? (
            <>
              <small>Signed in as {user.email}</small>
              <div className="flex flex-wrap gap-2">
                <button
                  className="primary"
                  onClick={() =>
                    action(async () => {
                      const payload = backupJSON(useStudio.getState());
                      const previous = await getDoc(ref);
                      if (
                        previous.exists() &&
                        !confirm(
                          "Replace your existing cloud backup with the data on this device?",
                        )
                      )
                        return "Backup canceled.";
                      await setDoc(ref, {
                        version: 1,
                        payload,
                        savedAt: serverTimestamp(),
                      });
                      return "Backup saved to Firestore.";
                    })
                  }
                >
                  Back up now
                </button>
                <button
                  onClick={() =>
                    action(async () => {
                      const snap = await getDoc(ref);
                      if (!snap.exists()) return "No cloud backup yet.";
                      const data = snap.data();
                      if (
                        data.version !== 1 ||
                        typeof data.payload !== "string"
                      )
                        throw Error("Invalid backup version.");
                      const state = readBackup(data.payload);
                      if (
                        !confirm(
                          "Replace all local practice data with the backup from " +
                            data.savedAt.toDate().toLocaleString() +
                            "?",
                        )
                      )
                        return "Restore canceled.";
                      useStudio.setState(state, true);
                      return "Backup restored on this device.";
                    })
                  }
                >
                  Restore
                </button>
                <button
                  onClick={() =>
                    action(async () => {
                      await signOut(service.auth);
                      return "Signed out. Local data is still on this device.";
                    })
                  }
                >
                  Sign out
                </button>
              </div>
              <small>
                Signing out keeps this browser’s local data. Erase local data
                separately on shared devices.
              </small>
              <details>
                <summary>Cloud deletion</summary>
                <button
                  onClick={() =>
                    action(async () => {
                      if (!confirm("Permanently delete your cloud backup?"))
                        return "Canceled.";
                      await deleteDoc(ref);
                      return "Cloud backup deleted.";
                    })
                  }
                >
                  Delete backup
                </button>
                <button
                  onClick={() =>
                    action(async () => {
                      if (
                        !confirm(
                          "Permanently remove this account and its backup? Local data will remain.",
                        )
                      )
                        return "Canceled.";
                      await deleteDoc(ref);
                      await deleteUser(user);
                      return "Account and cloud backup deleted.";
                    })
                  }
                >
                  Delete cloud account
                </button>
              </details>
            </>
          ) : (
            <>
              <label>
                Email
                <input
                  className="w-full"
                  type="email"
                  autoComplete="email"
                  required
                  ref={mail}
                />
              </label>
              <label>
                Password · 8 characters minimum
                <input
                  className="w-full"
                  type="password"
                  minLength={8}
                  required
                  ref={password}
                  autoComplete="current-password"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") login(false);
                  }}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button className="primary" onClick={() => login(false)}>
                  Sign in
                </button>
                <button onClick={() => login(true)}>Create account</button>
                <button
                  onClick={() => {
                    if (mail.current!.reportValidity())
                      action(async () => {
                        await sendPasswordResetEmail(
                          service.auth,
                          mail.current!.value.trim(),
                        );
                        return "If an account exists, check your inbox.";
                      });
                  }}
                >
                  Reset password
                </button>
              </div>
            </>
          )}
        </fieldset>
      )}
      <div role="status">{busy ? "Working…" : message}</div>
      {error && <div role="alert">{error}</div>}
    </div>
  );
}
