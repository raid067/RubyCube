import { readFileSync } from "node:fs"; // Runs against the dedicated release project. Uses only temporary test accounts.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
} from "firebase/auth";
import {
  setLogLevel,
  getFirestore,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
} from "firebase/firestore/lite";
async function hosted() {
  const response = await fetch(
    "https://rubycube-studio.web.app/__/firebase/init.json",
  );
  assert.equal(response.status, 200);
  return response.json();
}
const config = process.argv.includes("--stdin")
  ? JSON.parse(readFileSync(0, "utf8"))
  : await hosted();
assert.equal(config.projectId, "rubycube-studio");
setLogLevel("silent");
const accounts = [];
async function client(register) {
  const app = initializeApp(config, randomUUID());
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  const c = { app, db: getFirestore(app) };
  accounts.push(c);
  if (register)
    c.user = (
      await createUserWithEmailAndPassword(
        auth,
        "qa-" + randomUUID() + "@example.com",
        randomUUID() + "!a3X",
      )
    ).user;
  return c;
}
try {
  const a = await client(true),
    b = await client(true),
    guest = await client(false);
  const ref = (c) => doc(c.db, "backups", a.user.uid);
  const data = {
    payload: '{"history":[]}',
    version: 1,
    savedAt: serverTimestamp(),
  };
  a.ref = ref(a);
  await setDoc(a.ref, data);
  assert.equal((await getDoc(a.ref)).data().payload, data.payload);
  await setDoc(a.ref, { ...data, payload: '{"history":[],"done":[1]}' });
  for (const c of [guest, b]) {
    await assert.rejects(getDoc(ref(c)), { code: "permission-denied" });
    await assert.rejects(setDoc(ref(c), data), { code: "permission-denied" });
  }
  await assert.rejects(setDoc(a.ref, { ...data, extra: "unexpected" }), {
    code: "permission-denied",
  });
  await assert.rejects(
    setDoc(a.ref, { ...data, payload: "x".repeat(200001) }),
    { code: "permission-denied" },
  );
  const day = String(Math.floor(Date.now() / 86400000));
  const score = (c) => doc(c.db, "daily", day, "scores", a.user.uid);
  a.score = score(a);
  await setDoc(a.score, { ms: 86399999 });
  await setDoc(a.score, { ms: 86399998 });
  const denied = { code: "permission-denied" };
  for (const c of [guest, b])
    await assert.rejects(setDoc(score(c), { ms: 50000 }), denied);
  await assert.rejects(setDoc(a.score, { ms: 86400000 }), denied);
  await assert.rejects(setDoc(a.score, { ms: -1 }), denied);
  await assert.rejects(
    setDoc(a.score, { ms: 15000, email: "private" }),
    denied,
  );
  await assert.rejects(
    setDoc(doc(a.db, "daily", String(Number(day) - 1), "scores", a.user.uid), {
      ms: 15000,
    }),
    denied,
  );
  const board = collection(guest.db, "daily", day, "scores");
  await getDocs(query(board, orderBy("ms"), limit(25)));
  await assert.rejects(getDocs(board), denied);
  console.log(
    "Private backups, daily score ownership, best time, valid day and public standings passed",
  );
} finally {
  for (const c of accounts) {
    if (c.score) await deleteDoc(c.score);
    if (c.ref) await deleteDoc(c.ref);
    if (c.user) await deleteUser(c.user);
    await deleteApp(c.app);
  }
  console.log("Temporary accounts and backup removed");
}
