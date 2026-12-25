const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, before, test } = require("node:test");

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mini-insta-test-"));
process.env.DATA_FILE = path.join(tempDir, "data.json");
process.env.UPLOAD_DIR = path.join(tempDir, "uploads");

const app = require("../index");
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("login creates a profile that can be viewed and found by search", async () => {
  const loginResponse = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: "test-user" }),
    redirect: "manual"
  });

  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get("location"), "/profile/test-user");

  const profileResponse = await fetch(`${baseUrl}/profile/test-user`);
  assert.equal(profileResponse.status, 200);
  assert.match(await profileResponse.text(), /test-user/);

  const searchResponse = await fetch(`${baseUrl}/search?query=TEST`);
  assert.equal(searchResponse.status, 200);
  const results = await searchResponse.json();
  assert.equal(results.length, 1);
  assert.equal(results[0].username, "test-user");
  assert.equal(results[0].profilePic, "/images/default.png");
  assert.equal(results[0].bio, "Hey, I am new on InstaPage!");
  assert.equal(typeof results[0].followers, "number");
  assert.equal(typeof results[0].following, "number");
});
