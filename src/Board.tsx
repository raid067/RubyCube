import { useState } from "react";
import { Link } from "react-router-dom";
import { clock } from "./stats";
export function Board({ day, best }: { day: string; best: number }) {
  const [rows, show] = useState<{ id: string; ms: number }[] | null>(null),
    [busy, wait] = useState(false),
    [notice, say] = useState(""),
    [uid, identify] = useState("");
  async function action(mode: "read" | "post" | "remove") {
    wait(true);
    say("");
    try {
      const [{ cloudConnection }, fs] = await Promise.all([
        import("./Cloud"),
        import("firebase/firestore/lite"),
      ]);
      const { auth, db } = await cloudConnection();
      await auth.authStateReady();
      const user = auth.currentUser;
      identify(user?.uid || "");
      const scores = fs.collection(
        db,
        "daily",
        String(Date.parse(day + "T00:00:00Z") / 86400000),
        "scores",
      );
      if (mode !== "read") {
        if (!user) {
          say("Sign in under Settings to publish or withdraw your time.");
          return;
        }
        const ref = fs.doc(scores, user.uid);
        if (mode === "post") {
          const old = await fs.getDoc(ref);
          if (!old.exists() || best < old.data().ms)
            await fs.setDoc(ref, { ms: Math.round(best) });
          say("Your best submitted time is on the board.");
        } else {
          await fs.deleteDoc(ref);
          say("Your entry was withdrawn.");
        }
      }
      const snapshot = await fs.getDocs(
        fs.query(scores, fs.orderBy("ms"), fs.limit(25)),
      );
      show(snapshot.docs.map((d) => ({ id: d.id, ms: d.data().ms })));
    } catch {
      say(
        "Leaderboard unavailable. Check your connection and retry on the hosted app.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Daily leaderboard</summary>
      <p>
        Top 25 self-reported times. Publishing shares your time under a numbered
        cuber ID. <Link to="/settings">Account settings</Link>
      </p>
      <fieldset disabled={busy}>
        <button onClick={() => action("read")}>
          {rows ? "Refresh standings" : "Load standings"}
        </button>
        {Number.isFinite(best) &&
          day === new Date().toISOString().slice(0, 10) && (
            <button onClick={() => action("post")}>
              Publish my best · {clock(best)} s
            </button>
          )}
        {uid && (
          <button onClick={() => action("remove")}>Withdraw my entry</button>
        )}
      </fieldset>
      {rows?.length === 0 && <p>No submitted times yet.</p>}
      {rows && (
        <ol>
          {rows.map((r, i) => (
            <li key={r.id}>
              {i + 1}. Cuber{" "}
              {Array.from(r.id).reduce(
                (n, c) => (n * 31 + c.charCodeAt(0)) % 1000000,
                0,
              )}{" "}
              {r.id === uid ? "(you)" : ""} · {clock(r.ms)} s
            </li>
          ))}
        </ol>
      )}
      <p role="status">{busy ? "Loading…" : notice}</p>
    </details>
  );
}
