const { spawn } = require('child_process');
const child = spawn('npm', ['run', 'dev'], { cwd: __dirname, stdio: 'inherit' });
child.on('error', (err) => {
  console.error('Failed to start npm run dev:', err);
  process.exit(1);
});