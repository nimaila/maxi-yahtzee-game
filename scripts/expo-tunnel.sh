#!/usr/bin/env bash
set -e

PORT="${EXPO_PORT:-8081}"
CLOUDFLARED_BIN="${CLOUDFLARED_BIN:-/tmp/cloudflared}"

echo "🎲 Maxi Yahtzee — Expo Tunnel Setup"
echo "======================================"

# ── 1. Install dependencies ────────────────────────────────────────────────
echo ""
echo "📦 Installing dependencies..."
pnpm install

# ── 2. Download cloudflared if not present ────────────────────────────────
if ! command -v cloudflared &>/dev/null && [ ! -x "$CLOUDFLARED_BIN" ]; then
  echo ""
  echo "☁️  Downloading cloudflared..."
  curl -L --silent \
    https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
    -o "$CLOUDFLARED_BIN"
  chmod +x "$CLOUDFLARED_BIN"
fi
CF_CMD="${CLOUDFLARED_BIN}"
command -v cloudflared &>/dev/null && CF_CMD="cloudflared"

# ── 3. Start cloudflare tunnel first to capture URL ───────────────────────
echo ""
echo "☁️  Starting Cloudflare tunnel on port $PORT..."
TUNNEL_LOG=$(mktemp /tmp/cf-tunnel-XXXXXX.log)

"$CF_CMD" tunnel --url "http://localhost:$PORT" --no-autoupdate --protocol http2 \
  > "$TUNNEL_LOG" 2>&1 &
CF_PID=$!

echo "⏳ Waiting for tunnel URL..."
TUNNEL_URL=""
for i in $(seq 1 40); do
  TUNNEL_URL=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -1)
  if [ -n "$TUNNEL_URL" ]; then break; fi
  sleep 1
done

if [ -z "$TUNNEL_URL" ]; then
  echo ""
  echo "❌ Could not get tunnel URL. Ensure:"
  echo "   • Outbound TCP port 7844 is open (Full network access required)"
  echo "   • Run this session with Full Network Access enabled"
  echo ""
  cat "$TUNNEL_LOG" | tail -10
  kill "$CF_PID" 2>/dev/null || true
  exit 1
fi

TUNNEL_HOST=$(echo "$TUNNEL_URL" | sed 's|https://||')
echo "✅ Tunnel URL assigned: $TUNNEL_URL"

# cloudflared prints the URL before it confirms edge connectivity, so wait
# for the actual "Registered tunnel connection" line (or a precheck failure)
# before trusting the tunnel is usable.
echo "⏳ Verifying tunnel connectivity..."
CONNECTED=""
for i in $(seq 1 30); do
  if grep -q "Registered tunnel connection" "$TUNNEL_LOG"; then
    CONNECTED=1
    break
  fi
  if grep -q "critical failures\|i/o timeout" "$TUNNEL_LOG"; then
    break
  fi
  sleep 1
done

if [ -z "$CONNECTED" ]; then
  echo ""
  echo "❌ Cloudflare tunnel could not connect to the edge (port 7844 blocked)."
  echo "   This session's network policy doesn't allow outbound TCP/UDP on port 7844."
  echo "   Re-run with 'Full network access' enabled for this environment."
  echo ""
  kill "$CF_PID" 2>/dev/null || true
  exit 1
fi
echo "✅ Tunnel connected"

# ── 4. Start Metro bundler with tunnel hostname ────────────────────────────
echo ""
echo "🚀 Starting Metro bundler (port $PORT)..."
METRO_LOG=$(mktemp /tmp/metro-XXXXXX.log)

CI=1 REACT_NATIVE_PACKAGER_HOSTNAME="$TUNNEL_HOST" \
  npx expo start --port "$PORT" > "$METRO_LOG" 2>&1 &
METRO_PID=$!

echo "⏳ Waiting for Metro to be ready..."
for i in $(seq 1 60); do
  if curl -s -o /dev/null "http://localhost:$PORT/"; then break; fi
  sleep 1
done

# ── 5. Generate QR code ────────────────────────────────────────────────────
EXPO_URL="exps://$TUNNEL_HOST"
echo ""
echo "📱 Expo URL: $EXPO_URL"
node scripts/generate_qr.mjs "$EXPO_URL"
echo ""
echo "📸 QR code image saved → expo-qr-code.png"
echo "🎲 Open Expo Go on your phone and scan!"
echo ""
echo "──────────────────────────────────────────"
echo "Metro PID    : $METRO_PID  (logs: $METRO_LOG)"
echo "Cloudflared  : $CF_PID    (logs: $TUNNEL_LOG)"
echo "Tunnel URL   : $TUNNEL_URL"
echo "──────────────────────────────────────────"
echo ""
echo "Press Ctrl+C to stop all services"

# Keep running — forward signals to children
trap "kill $METRO_PID $CF_PID 2>/dev/null; echo 'Stopped.'; exit 0" INT TERM
wait $METRO_PID
