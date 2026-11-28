const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const app = require('./app');

// Configure test environment
const PORT = 5001;

function makeRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = res.headers['content-type']?.includes('application/json')
            ? JSON.parse(data)
            : data;
          resolve({ status: res.statusCode, headers: res.headers, data: parsed, raw: data });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, data, raw: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.write(payload);
    }
    req.end();
  });
}

async function runAcceptanceTests() {
  console.log('\n======================================================');
  console.log('       NEXUS RESEARCH ACCEPTANCE TEST SUITE           ');
  console.log('======================================================\n');

  // Connect to DB and start HTTP server on port 5001
  await connectDB();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`[Setup] Test server listening on http://127.0.0.1:${PORT}`);

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✓ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ FAIL: ${name}`);
      console.error(`    ${err.message}`);
      if (err.stack) console.error(`    ${err.stack.split('\n')[1]}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------------------
    // TEST GROUP 1: Health & System Diagnostics
    // -------------------------------------------------------------------------
    console.log('\n--- Group 1: Health & Diagnostics ---');

    await test('GET /health returns 200 ok and uptime', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: '/health',
        method: 'GET',
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.status, 'ok');
      assert.strictEqual(typeof res.data.uptime, 'number');
    });

    // -------------------------------------------------------------------------
    // TEST GROUP 2: Authentication & Token Security
    // -------------------------------------------------------------------------
    console.log('\n--- Group 2: Authentication & Session Hardening ---');

    const testEmail = `acceptance_${Date.now()}@nexus.local`;
    let accessToken = '';
    let refreshToken = '';

    await test('POST /api/auth/register rejects common password', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/register',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { name: 'Tester', email: `common_${Date.now()}@nexus.local`, password: 'password123456' }
      );
      assert.strictEqual(res.status, 400);
      assert(res.data.error.includes('common') || res.data.error.includes('Password'));
    });

    await test('POST /api/auth/register succeeds with strong password (12+ chars)', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/register',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { name: 'Tester Valid', email: testEmail, password: 'SuperSecurePass_2026!', role: 'academic' }
      );
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert(res.data.data.accessToken);
      assert(res.data.data.refreshToken);
      assert.strictEqual(res.data.data.user.email, testEmail);
    });

    await test('POST /api/auth/login succeeds and returns auth tokens', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/login',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { email: testEmail, password: 'SuperSecurePass_2026!' }
      );
      assert.strictEqual(res.status, 200);
      accessToken = res.data.data.accessToken;
      refreshToken = res.data.data.refreshToken;
      assert(accessToken, 'Access token must be returned');
      assert(refreshToken, 'Refresh token must be returned');
    });

    await test('POST /api/auth/login returns generic 401 for wrong credentials', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/login',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { email: testEmail, password: 'WrongPassword123!' }
      );
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.data.error, 'Invalid credentials');
    });

    let rotatedRefreshToken = '';
    let oldRefreshToken = '';
    await test('POST /api/auth/refresh rotates token and returns NEW refreshToken', async () => {
      oldRefreshToken = refreshToken;
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/refresh',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { refreshToken: oldRefreshToken }
      );
      assert.strictEqual(res.status, 200);
      assert(res.data.data.accessToken, 'Must return new accessToken');
      assert(res.data.data.refreshToken, 'Must return new rotated refreshToken');
      assert.notStrictEqual(res.data.data.refreshToken, oldRefreshToken, 'Rotated token must differ from old token');
      accessToken = res.data.data.accessToken;
      rotatedRefreshToken = res.data.data.refreshToken;
    });

    await test('POST /api/auth/refresh with invalidated old token returns 401', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/refresh',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { refreshToken: oldRefreshToken } // Old token!
      );
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.data.error, 'Invalid refresh token');
    });

    await test('GET /api/auth/me returns authenticated user info', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: '/api/auth/me',
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.user.email, testEmail);
    });

    // -------------------------------------------------------------------------
    // TEST GROUP 3: Integrity Hub Verification Endpoints
    // -------------------------------------------------------------------------
    console.log('\n--- Group 3: Integrity Hub Endpoints ---');

    await test('POST /api/integrity/verify-doi handles empty or malformed DOI safely', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/integrity/verify-doi',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { doi: 'invalid-doi-format' }
      );
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.doiValid, false);
      assert.strictEqual(res.data.data.verified, false);
    });

    await test('POST /api/integrity/check-citation without DOI returns ungrounded with guidance', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/integrity/check-citation',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { title: 'Some Paper Title' }
      );
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.grounded, false);
      assert(res.data.data.reason.includes('No DOI supplied'));
    });

    // -------------------------------------------------------------------------
    // TEST GROUP 4: Research Agent Execution, SSE Streaming & Export
    // -------------------------------------------------------------------------
    console.log('\n--- Group 4: Research Pipeline, Stream & Export ---');

    let researchSessionId = '';

    await test('POST /api/research/initiate starts async session (202 Accepted)', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/research/initiate',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
        },
        { query: 'quantum computing error correction surface codes', profile: 'academic' }
      );
      assert.strictEqual(res.status, 202);
      assert(res.data.data.sessionId);
      researchSessionId = res.data.data.sessionId;
    });

    await test('GET /api/research/stream/:sessionId streams events and completes', async () => {
      // Connect to SSE stream
      const events = [];
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          req.destroy();
          resolve(); // Let timeout proceed and inspect captured events
        }, 12000);

        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: PORT,
            path: `/api/research/stream/${researchSessionId}`,
            method: 'GET',
          },
          (res) => {
            res.on('data', (chunk) => {
              const lines = chunk.toString().split('\n');
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  try {
                    const parsed = JSON.parse(line.slice(6));
                    events.push(parsed);
                    if (parsed.done || parsed.status === 'failed') {
                      clearTimeout(timeout);
                      req.destroy();
                      resolve();
                      return;
                    }
                  } catch (e) {}
                }
              }
            });
          }
        );
        req.on('error', (e) => {
          clearTimeout(timeout);
          resolve();
        });
        req.end();
      });

      assert(events.length > 0, 'Stream must deliver events');
      assert(events.some((e) => e.status === 'connected'), 'Stream must emit connected event');
      console.log(`    (Received ${events.length} stream events for session ${researchSessionId})`);
    });

    // Wait briefly for agent to persist completion
    await new Promise((r) => setTimeout(r, 1500));

    await test('GET /api/research/result/:sessionId returns completed session with isMock flag', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: `/api/research/result/${researchSessionId}`,
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200);
      const session = res.data.data.session;
      assert.strictEqual(session.status, 'completed');
      assert(session.synthesis && session.synthesis.summary, 'Must contain synthesis summary');
      assert(Array.isArray(session.sources), 'Must contain sources array');
      assert(typeof session.isMock === 'boolean', 'isMock flag must be a boolean');
    });

    await test('GET /api/research/export/markdown/:sessionId downloads formatted report', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: `/api/research/export/markdown/${researchSessionId}`,
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200);
      assert(res.headers['content-disposition'].includes('.md'));
      assert(res.raw.includes('# Research Synthesis Report') || res.raw.includes('SIMULATED DATA'));
    });

    await test('GET /api/research/export/bibtex/:sessionId downloads escaped BibTeX', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: `/api/research/export/bibtex/${researchSessionId}`,
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200);
      assert(res.headers['content-disposition'].includes('.bib'));
      assert(res.raw.includes('@article{s1,'));
    });

    // -------------------------------------------------------------------------
    // TEST GROUP 5: Sessions Management & Robustness
    // -------------------------------------------------------------------------
    console.log('\n--- Group 5: Sessions Management & Edge Cases ---');

    await test('GET /api/sessions lists sessions and handles special regex query safely', async () => {
      // Test regex characters that previously broke new RegExp()
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: `/api/sessions?q=${encodeURIComponent('[quantum]+(error)?')}`,
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200, 'Regex special characters must not throw 500 error');
      assert(Array.isArray(res.data.data.sessions));
    });

    await test('GET /api/sessions/:id handles malformed ID with 400 Bad Request', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: '/api/sessions/not-a-valid-mongo-id-1234',
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 400, 'Invalid MongoDB ID format must return 400');
      assert.strictEqual(res.data.error, 'Invalid ID format');
    });

    await test('DELETE /api/sessions/:id deletes session', async () => {
      const res = await makeRequest({
        hostname: '127.0.0.1',
        port: PORT,
        path: `/api/sessions/${researchSessionId}`,
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.message, 'Deleted');
    });

    await test('POST /api/auth/logout successfully revokes refresh token', async () => {
      const res = await makeRequest(
        {
          hostname: '127.0.0.1',
          port: PORT,
          path: '/api/auth/logout',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        { refreshToken: rotatedRefreshToken }
      );
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.data.message, 'Logged out');
    });

  } finally {
    server.close();
    await mongoose.disconnect();
    console.log('\n======================================================');
    console.log(`Acceptance Test Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');
  }

  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

runAcceptanceTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
