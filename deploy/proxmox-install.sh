#!/usr/bin/env bash
# =====================================================================================
#  Wavelength on Proxmox, behind a Cloudflare Tunnel, at your own (sub)domain
#
#  Run on the Proxmox host as root (Proxmox web UI → your node → ">_ Shell"), as one command:
#
#    export WL_DOMAIN=music.example.com WL_ADMIN=yourname WL_DEFAULTS=1; \
#    bash -c "$(curl -fsSL https://raw.githubusercontent.com/max5038/wavelength-web/main/deploy/proxmox-install.sh)"
#
#  No domain yet? Use WL_DOMAIN=later (or press Enter at the question) and connect it afterwards with
#    pct exec CTID -- /usr/local/bin/wavelength-tunnel music.example.com
#  Optional: WL_CTID, WL_STORAGE, WL_BRIDGE pick the container ID / disk storage / bridge;
#  WL_DEFAULTS=1 uses the defaults for anything not given. Anything left out is asked for.
#  (The admin password is always asked for, so it doesn't end up in your shell history.)
#
#  It creates a small Debian container (LXC), installs Node.js, yt-dlp and Wavelength as a service,
#  creates your admin account, and connects a Cloudflare Tunnel to music.yourdomain.com (HTTPS,
#  no port forwarding). The only manual step is one Cloudflare login link it shows you.
#
#  Needs: your domain's DNS on Cloudflare. (If the repo is ever made private, also set WL_GITHUB_TOKEN to a
#  token with Contents: Read-only on it, and add  -H "Authorization: Bearer $WL_GITHUB_TOKEN"  to the curl.)
# =====================================================================================
set -euo pipefail

REPO="${WL_REPO:-max5038/wavelength-web}"
c_step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
c_ok()   { printf '\033[1;32m    %s\033[0m\n' "$*"; }
die()    { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "Run this as root on the Proxmox host."
command -v pct >/dev/null && command -v pveam >/dev/null || die "This isn't a Proxmox host (no pct). Open your node's Shell in the Proxmox web UI and run it there."

# ---------------------------------------------------------------- questions
c_step "A few questions"
DOMAIN_RE='^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$'
DOMAIN="${WL_DOMAIN-ask}"
[ "$DOMAIN" = later ] || [ "$DOMAIN" = none ] && DOMAIN=""
while [ -n "$DOMAIN" ] && [[ ! "$DOMAIN" =~ $DOMAIN_RE ]]; do
  read -rp "    Address for Wavelength (e.g. music.example.com), or press Enter to add it later: " DOMAIN
done
[ -n "$DOMAIN" ] || c_ok "No domain for now: Wavelength will run on your home network, and you can connect a domain later"
TOKEN="${WL_GITHUB_TOKEN:-}"
if [ -z "$TOKEN" ] && ! curl -fsS -o /dev/null "https://api.github.com/repos/$REPO"; then
  # only a private repo needs a token
  while [ -z "$TOKEN" ]; do read -rsp "    $REPO is private: GitHub token with read access: " TOKEN; echo; done
fi
if [ -n "$TOKEN" ]; then
  curl -fsS -o /dev/null -H "Authorization: Bearer $TOKEN" "https://api.github.com/repos/$REPO" \
    || die "That GitHub token can't read $REPO. Make sure it includes the repository with Contents: Read-only."
fi
c_ok "Code: github.com/$REPO"

ADMIN="${WL_ADMIN:-}"
while [[ ! "$ADMIN" =~ ^[A-Za-z0-9._-]{3,32}$ ]]; do read -rp "    Your Wavelength admin username (3-32 letters, numbers, . _ -): " ADMIN; done
PASS="${WL_ADMIN_PASSWORD:-}"
while [ "${#PASS}" -lt 8 ]; do
  read -rsp "    Admin password (8+ characters): " PASS; echo
  read -rsp "    Same password again: " PASS2; echo
  [ "$PASS" = "$PASS2" ] || { echo "    They didn't match, try again."; PASS=""; }
done

NEXTID=$(pvesh get /cluster/nextid)
CTID="${WL_CTID:-}"; [ -n "$CTID" ] || [ -n "${WL_DEFAULTS:-}" ] || read -rp "    Container ID [$NEXTID]: " CTID; CTID="${CTID:-$NEXTID}"
pct status "$CTID" >/dev/null 2>&1 && die "Container $CTID already exists. Pick another ID (or remove it first)."
DEFAULT_STORAGE=$(pvesm status -content rootdir 2>/dev/null | awk 'NR>1 && $3=="active" {print $1}' | grep -m1 -x 'local-lvm' || pvesm status -content rootdir | awk 'NR>1 && $3=="active" {print $1; exit}')
STORAGE="${WL_STORAGE:-}"; [ -n "$STORAGE" ] || [ -n "${WL_DEFAULTS:-}" ] || read -rp "    Storage for the container's disk [$DEFAULT_STORAGE]: " STORAGE; STORAGE="${STORAGE:-$DEFAULT_STORAGE}"
BRIDGE="${WL_BRIDGE:-}"; [ -n "$BRIDGE" ] || [ -n "${WL_DEFAULTS:-}" ] || read -rp "    Network bridge [vmbr0]: " BRIDGE; BRIDGE="${BRIDGE:-vmbr0}"

# ---------------------------------------------------------------- container
c_step "Downloading the Debian container template"
pveam update >/dev/null || true
# only templates for this machine's processor (the list also has ARM builds, which can't run on a PC)
ARCH=$(dpkg --print-architecture)
TEMPLATE=$(pveam available --section system | awk '{print $2}' | grep -E "^debian-1[2-9]-standard_.*_${ARCH}\\." | sort -V | tail -1)
[ -n "$TEMPLATE" ] || die "No Debian template found (pveam available)."
TPL_STORE=$(pvesm status -content vztmpl | awk 'NR>1 && $3=="active" {print $1; exit}')
[ -n "$TPL_STORE" ] || die "No storage on this host accepts container templates (enable 'Container template' on 'local')."
pveam list "$TPL_STORE" | grep -q "$TEMPLATE" || pveam download "$TPL_STORE" "$TEMPLATE"
c_ok "$TEMPLATE"

c_step "Creating container $CTID (2 cores, 1 GB RAM, 8 GB disk)"
pct create "$CTID" "$TPL_STORE:vztmpl/$TEMPLATE" \
  --hostname wavelength --cores 2 --memory 1024 --swap 512 \
  --rootfs "$STORAGE:8" --net0 "name=eth0,bridge=$BRIDGE,ip=dhcp" \
  --unprivileged 1 --features nesting=1 --onboot 1 --ostype debian \
  --description "Wavelength music server${DOMAIN:+ — https://$DOMAIN}" >/dev/null
pct start "$CTID"
for _ in $(seq 1 60); do pct exec "$CTID" -- getent hosts deb.debian.org >/dev/null 2>&1 && break; sleep 2; done
pct exec "$CTID" -- getent hosts deb.debian.org >/dev/null 2>&1 || die "Container $CTID has no internet (check bridge $BRIDGE / DHCP)."
c_ok "Container is up"

# ---------------------------------------------------------------- inside the container
SECRETS=$(mktemp); chmod 600 "$SECRETS"
printf 'TOKEN=%q\nDOMAIN=%q\nADMIN=%q\nPASS=%q\nREPO=%q\n' "$TOKEN" "$DOMAIN" "$ADMIN" "$PASS" "$REPO" > "$SECRETS"
SETUP=$(mktemp)
cat > "$SETUP" <<'INSIDE'
#!/usr/bin/env bash
set -euo pipefail
source /root/wl-secrets; rm -f /root/wl-secrets
export DEBIAN_FRONTEND=noninteractive
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m    %s\033[0m\n' "$*"; }

step "Installing Node.js, git and yt-dlp"
apt-get update -qq
apt-get install -y -qq curl ca-certificates git gnupg python3 >/dev/null
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  # NodeSource's Node 22; if it doesn't support this Debian yet, Debian's own Node.js (20+) works too
  if curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null 2>&1; then apt-get install -y -qq nodejs >/dev/null
  else apt-get install -y -qq nodejs npm >/dev/null; fi
fi
curl -fsSL -o /usr/local/bin/yt-dlp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp
chmod +x /usr/local/bin/yt-dlp
ok "Node $(node -v), yt-dlp $(/usr/local/bin/yt-dlp --version)"

step "Downloading Wavelength"
if [ -n "$TOKEN" ]; then # private repo only
  git config --global credential.helper store
  printf 'https://x-access-token:%s@github.com\n' "$TOKEN" > /root/.git-credentials
  chmod 600 /root/.git-credentials
fi
if [ -d /opt/wavelength/.git ]; then git -C /opt/wavelength pull -q --ff-only
else git clone -q --depth 1 "https://github.com/$REPO.git" /opt/wavelength; fi
cd /opt/wavelength
npm ci --omit=dev --no-audit --no-fund --loglevel=error
ok "Version $(node -p 'require("./package.json").version')"

step "Setting up the Wavelength service"
id wavelength >/dev/null 2>&1 || useradd --system --home-dir /var/lib/wavelength --shell /usr/sbin/nologin wavelength
mkdir -p /var/lib/wavelength && chown wavelength:wavelength /var/lib/wavelength && chmod 750 /var/lib/wavelength
cat > /etc/systemd/system/wavelength.service <<'UNIT'
[Unit]
Description=Wavelength music server
After=network-online.target
Wants=network-online.target

[Service]
User=wavelength
WorkingDirectory=/opt/wavelength
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=DATA_DIR=/var/lib/wavelength
Environment=SIGNUP_MODE=invite
Environment=YTDLP_PATH=/usr/local/bin/yt-dlp
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
UNIT
cat > /usr/local/bin/wavelength-update <<'UPD'
#!/usr/bin/env bash
# Update Wavelength (and yt-dlp) to the latest version, then restart it.
set -euo pipefail
cd /opt/wavelength
git pull -q --ff-only
npm ci --omit=dev --no-audit --no-fund --loglevel=error
/usr/local/bin/yt-dlp -U -q || true
systemctl restart wavelength
echo "Wavelength $(node -p 'require("./package.json").version') is running."
UPD
chmod +x /usr/local/bin/wavelength-update
systemctl daemon-reload
systemctl enable -q --now wavelength
for _ in $(seq 1 30); do curl -fs -o /dev/null http://127.0.0.1:3000/login && break; sleep 1; done
curl -fs -o /dev/null http://127.0.0.1:3000/login || { journalctl -u wavelength -n 30 --no-pager; exit 1; }
ok "Running on port 3000"

step "Creating your admin account"
BODY=$(node -e 'console.log(JSON.stringify({ username: process.argv[1], password: process.argv[2] }))' "$ADMIN" "$PASS")
CODE=$(curl -s -o /tmp/reg.json -w '%{http_code}' -X POST http://127.0.0.1:3000/api/auth/register \
  -H 'Content-Type: application/json' -H 'X-Requested-With: wavelength' --data "$BODY")
if [ "$CODE" = 200 ]; then ok "Admin account \"$ADMIN\" created"
else echo "    Couldn't create the account ($CODE): $(cat /tmp/reg.json)"; echo "    (If one already exists, sign in with it.)"; fi
rm -f /tmp/reg.json

cat > /usr/local/bin/wavelength-tunnel <<'TUN'
#!/usr/bin/env bash
# Connect Wavelength to your domain with a Cloudflare Tunnel:  wavelength-tunnel music.example.com
# (the domain's DNS must be on Cloudflare and active). Safe to run again, e.g. to change the address.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m    %s\033[0m\n' "$*"; }
DOMAIN="${1:-}"
[[ "$DOMAIN" =~ ^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$ ]] || { echo "Usage: wavelength-tunnel music.example.com"; exit 1; }
step "Connecting the Cloudflare Tunnel for https://$DOMAIN"
if ! command -v cloudflared >/dev/null; then
  curl -fsSL -o /tmp/cloudflared.deb "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-$(dpkg --print-architecture).deb"
  apt-get install -y -qq /tmp/cloudflared.deb >/dev/null && rm -f /tmp/cloudflared.deb
fi
if [ ! -f /root/.cloudflared/cert.pem ]; then
  printf '\n\033[1;33m    Open the link below (on your phone or computer), sign in to Cloudflare and pick your domain.\n    This window carries on by itself afterwards.\033[0m\n\n'
  cloudflared tunnel login
fi
cloudflared tunnel list -n wavelength -o json 2>/dev/null | grep -q '"id"' || cloudflared tunnel create wavelength >/dev/null
TID=$(cloudflared tunnel list -n wavelength -o json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[0].id))')
mkdir -p /etc/cloudflared
cp "/root/.cloudflared/$TID.json" /etc/cloudflared/
cat > /etc/cloudflared/config.yml <<CFG
tunnel: $TID
credentials-file: /etc/cloudflared/$TID.json
ingress:
  - hostname: $DOMAIN
    service: http://localhost:3000
  - service: http_status:404
protocol: http2
CFG
cloudflared tunnel route dns --overwrite-dns wavelength "$DOMAIN" 2>&1 | sed 's/^/    /'
if [ ! -f /etc/systemd/system/cloudflared.service ]; then cloudflared --config /etc/cloudflared/config.yml service install >/dev/null 2>&1; fi
# Cloudflare's service file gives the first connection only 15 s, which slower links miss: allow 2 minutes
mkdir -p /etc/systemd/system/cloudflared.service.d
printf '[Service]\nTimeoutStartSec=120\n' > /etc/systemd/system/cloudflared.service.d/timeout.conf
systemctl daemon-reload
systemctl enable -q cloudflared && systemctl restart cloudflared
ok "Tunnel $TID is connected"
printf '\n\033[1;32m✔ Wavelength is live at https://%s\033[0m  (give the DNS a minute the first time)\n' "$DOMAIN"
TUN
chmod +x /usr/local/bin/wavelength-tunnel
if [ -n "$DOMAIN" ]; then /usr/local/bin/wavelength-tunnel "$DOMAIN"; fi
INSIDE
pct push "$CTID" "$SECRETS" /root/wl-secrets --perms 600
pct push "$CTID" "$SETUP" /root/wl-setup.sh --perms 700
rm -f "$SECRETS" "$SETUP"
pct exec "$CTID" -- bash /root/wl-setup.sh
pct exec "$CTID" -- rm -f /root/wl-setup.sh

IP=$(pct exec "$CTID" -- hostname -I | awk '{print $1}')
if [ -n "$DOMAIN" ]; then
  printf '\n\033[1;32m✔ Wavelength is live at https://%s\033[0m  (give the DNS a minute the first time)\n' "$DOMAIN"
  echo "    On your home network it's also at http://$IP:3000"
else
  printf '\n\033[1;32m✔ Wavelength is running on your home network at http://%s:3000\033[0m\n' "$IP"
  echo "    When your domain is active on Cloudflare, connect it with:"
  echo "      pct exec $CTID -- /usr/local/bin/wavelength-tunnel music.yourdomain.com"
fi
cat <<DONE
    Sign in as "$ADMIN". Invite others from your avatar menu → Invite.

    Container $CTID ("wavelength") starts with the host.
    Update later:   pct exec $CTID -- /usr/local/bin/wavelength-update
    Logs:           pct exec $CTID -- journalctl -u wavelength -f
    Check audio:    pct exec $CTID -- bash -c 'cd /opt/wavelength && npm run doctor'
DONE
