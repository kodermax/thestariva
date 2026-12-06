import { createTestDb } from "@thestariva/db/testing";
import { initAuth } from "./src/index";

const testDb = await createTestDb();
const auth = initAuth({
  baseUrl: "http://localhost:3000",
  productionUrl: "http://localhost:3000",
  secret: "test-secret-0123456789-0123456789-abcdef",
  database: testDb.db,
});

const email = "repro@test.local";
const password = "test-password-123";

console.time("signUp");
await auth.api.signUpEmail({ body: { email, password, name: "R" } });
console.timeEnd("signUp");

console.time("signIn");
try {
  const res = await auth.api.signInEmail({ body: { email, password } });
  console.timeEnd("signIn");
  console.log("sign-in ok, user:", res.user?.email);
} catch (e) {
  console.timeEnd("signIn");
  console.error("SIGN-IN FAILED:", e);
}
await testDb.close();
