# Test script - will be called with source
TOKEN=$(curl -s -X POST http://localhost:5173/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")

echo "=== STATS ==="
curl -s http://localhost:5173/api/stats -H "Authorization: ***

echo -e "\n=== AGENTS ==="
curl -s http://localhost:5173/api/agents -H "Authorization: *** | python3 -m json.tool 2>/dev/null | head -20

echo -e "\n=== AGENT TI ==="
curl -s http://localhost:5173/api/agents/ti -H "Authorization: *** | python3 -c "import sys,json;d=json.load(sys.stdin);print(f'Model: {d.get(\"model\")}, Online: {d.get(\"online\")}, Sessions: {len(d.get(\"sessions\",[]))}, Logs: {d.get(\"lastActivity\",\"none\")}')"
