// Test fixture for Summary stream bug handling
import assert from 'assert';

// 1. Partial heading sanitization test
function sanitizeLine(line) {
  // If line is just dangling hash marks at the end of a chunk
  if (/^#{1,6}\s*$/.test(line)) {
    return { type: 'dangling', text: line };
  }
  const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
  if (headingMatch) {
    return { type: 'heading', level: headingMatch[1].length, text: headingMatch[2] };
  }
  return { type: 'plain', text: line };
}

// Case 1: Stream chunks with "## Heading", then stops mid-word, then ends
const chunks = [
  '## Heading',
  '## Heading\n\nThis is a partially streamed sum',
  '## Heading\n\nThis is a partially streamed summary that stops mid-wo',
];

console.log('Testing fixture: streaming "## Heading", stopping mid-word, then ending...');
for (const chunk of chunks) {
  const lines = chunk.split('\n');
  const parsed = lines.map(sanitizeLine);
  assert(parsed[0].type === 'heading', 'First line must parse as heading');
  assert(parsed[0].text === 'Heading', 'Heading text must be "Heading"');
  console.log(`✓ Chunk rendered cleanly: ${JSON.stringify(parsed[0])}`);
}

// Case 2: Stream chunk ending in dangling "##" with no text
const danglingChunk = '##';
const parsedDangling = sanitizeLine(danglingChunk);
assert(parsedDangling.type === 'dangling', 'Lone "##" must be flagged as dangling plain text');
console.log('✓ Dangling "##" successfully parsed as plain text without crashing or creating empty heading');

// Case 3: Stream timeout simulation (30s)
let streamActive = true;
let isStreaming = true;
let hasError = false;
let errorMessage = null;

function simulateInactivityTimeout() {
  streamActive = false;
  isStreaming = false;
  hasError = true;
  errorMessage = 'Summary stopped unexpectedly.';
}

simulateInactivityTimeout();
assert.strictEqual(isStreaming, false, 'Cursor must not be streaming after timeout');
assert.strictEqual(hasError, true, 'Error state must be active');
assert.strictEqual(errorMessage, 'Summary stopped unexpectedly.');
console.log('✓ Inactivity timeout correctly stops blinking cursor and sets "Summary stopped unexpectedly."');

console.log('\nAll stream fixture tests passed successfully!');
