# Start server for Nexus Research
$env:NEWDIR = "C:\Users\Admin\Desktop\agentic research\nexus-research\server"
cd $env:NEWDIR
Write-Host "Starting Nexus Research server on port $env:PORT or 5000..."
node app.js