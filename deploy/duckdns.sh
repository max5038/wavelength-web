#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────────────────────
#  Wavelength — also reachable at a free DuckDNS address (yourname.duckdns.org)
#
#  Run on the Proxmox host (CTID is your Wavelength container, e.g. 101):
#    pct exec CTID -- bash -c "$(curl -fsSL https://raw.githubusercontent.com/max5038/wavelength-web/main/deploy/duckdns.sh)" _ yourname YOUR-DUCKDNS-TOKEN
#
#  Or inside the container:   bash duckdns.sh yourname YOUR-DUCKDNS-TOKEN
#
#  What it does (safe to run again):
#    1. keeps yourname.duckdns.org pointed at your home's public IP (checks every 5 minutes)
#    2. installs Caddy, which serves Wavelength there over HTTPS with a free Let's Encrypt certificate
#  You then forward ports 80 and 443 on your router to this container. Your Cloudflare address keeps working.
# ─────────────────────────────────────────────────────────────────────────────────────────────
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$PATH"
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m    %s\033[0m\n' "$*"; }
die()  { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

NAME="${1:-}"; NAME="${NAME%.duckdns.org}"; NAME="${NAME,,}"
TOKEN="${2:-}"
[[ "$NAME" =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?$ ]] || die "Usage: duckdns.sh yourname YOUR-DUCKDNS-TOKEN   (yourname = the part before .duckdns.org)"
[[ "$TOKEN" =~ ^[A-Za-z0-9-]{20,}$ ]] || die "That doesn't look like a DuckDNS token. Copy it from the top of https://www.duckdns.org after signing in."
[ "$(id -u)" = 0 ] || die "Run this as root inside the Wavelength container."
HOST="$NAME.duckdns.org"
systemctl is-active -q wavelength || die "The wavelength service isn't running in this container. Is this the right CTID?"

# ── 1. keep the DuckDNS name pointed at this network ───────────────────────────────────────────
step "Pointing $HOST at your home's public IP"
command -v curl >/dev/null || apt-get install -y -qq curl >/dev/null
mkdir -p /etc/wavelength
umask 077
printf 'DUCKDNS_NAME=%s\nDUCKDNS_TOKEN=%s\n' "$NAME" "$TOKEN" > /etc/wavelength/duckdns.env
umask 022
cat > /usr/local/bin/wavelength-duckdns-update <<'UPD'
#!/usr/bin/env bash
# Tells DuckDNS this network's current public IP (DuckDNS sees it from where the request comes from).
set -eu
. /etc/wavelength/duckdns.env
r=$(curl -fsS -m 20 "https://www.duckdns.org/update?domains=${DUCKDNS_NAME}&token=${DUCKDNS_TOKEN}&ip=" || echo FAILED)
[ "$r" = OK ] || { echo "DuckDNS update failed: $r"; exit 1; }
UPD
chmod 700 /usr/local/bin/wavelength-duckdns-update
cat > /etc/systemd/system/wavelength-duckdns.service <<'SVC'
[Unit]
Description=Update the Wavelength DuckDNS address
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/bin/wavelength-duckdns-update
SVC
cat > /etc/systemd/system/wavelength-duckdns.timer <<'TMR'
[Unit]
Description=Update the Wavelength DuckDNS address every 5 minutes
[Timer]
OnBootSec=30s
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
TMR
systemctl daemon-reload
/usr/local/bin/wavelength-duckdns-update || die "DuckDNS said no. Check the name ($NAME) is one of yours on duckdns.org and the token is right."
systemctl enable -q --now wavelength-duckdns.timer
PUBLIC_IP=$(curl -fsS -m 10 https://api.ipify.org 2>/dev/null || echo "?")
ok "$HOST → $PUBLIC_IP (re-checked every 5 minutes)"

# ── 2. HTTPS with Caddy ─────────────────────────────────────────────────────────────────────────
step "Installing Caddy for https://$HOST"
command -v caddy >/dev/null || { apt-get update -qq && apt-get install -y -qq caddy >/dev/null; }
CF=/etc/caddy/Caddyfile
# keep any other sites in the Caddyfile; (re)write only the Wavelength block
if [ -f "$CF" ] && grep -q '# wavelength-duckdns-begin' "$CF"; then
  sed -i '/# wavelength-duckdns-begin/,/# wavelength-duckdns-end/d' "$CF"
elif [ -f "$CF" ] && grep -q '^:80' "$CF" && [ "$(grep -vc '^\s*\(#.*\)\?$' "$CF")" -le 6 ]; then
  : > "$CF"   # Debian's sample "hello" page on port 80 would clash; drop it
fi
cat >> "$CF" <<CADDY
# wavelength-duckdns-begin
$HOST {
	encode zstd gzip
	reverse_proxy localhost:3000 {
		flush_interval -1
	}
}
# wavelength-duckdns-end
CADDY
caddy fmt --overwrite "$CF" >/dev/null 2>&1 || true
caddy validate --config "$CF" --adapter caddyfile >/dev/null 2>&1 || die "Caddy didn't accept $CF. Have a look with: caddy validate --config $CF"
systemctl enable -q caddy
systemctl restart caddy
ok "Caddy is running. It fetches the HTTPS certificate as soon as your router lets it in (next step)."

IP=$(hostname -I | awk '{print $1}')
printf '\n\033[1;32m✔ Nearly there.\033[0m Last step, on your router (usually under Port forwarding / NAT; on a BT Hub: Advanced settings → Firewall → Port forwarding):\n'
printf '    forward TCP port \033[1m80\033[0m  → %s port 80\n' "$IP"
printf '    forward TCP port \033[1m443\033[0m → %s port 443\n' "$IP"
printf '\n  Then run this to pick up the certificate straight away:  systemctl restart caddy\n'
printf '  and open \033[1mhttps://%s\033[0m on your phone \033[1mwith Wi-Fi off\033[0m (some routers can'"'"'t loop back to themselves).\n' "$HOST"
printf '  Problems? Caddy says what went wrong here:  journalctl -u caddy -n 30 --no-pager\n\n'
