@echo off
set PORT=8090
cd /d C:\Users\Bappi\Desktop\hermes-storage\agent-bridge
npx tsx src/server.ts > C:\Users\Bappi\Desktop\hermes-storage\agent-bridge\server.log 2>&1