# Deploy Wavelength on Proxmox with your own domain

One script, run on the Proxmox host, sets up everything:
a Debian container (LXC) → Node.js + yt-dlp + Wavelength as a service → your admin account →
a **Cloudflare Tunnel** to `https://music.yourdomain.com` (free HTTPS, no router port forwarding).

## Before you start
**Your domain's DNS is on Cloudflare** (the free plan is fine). That's all you need.

## Run it (one command)
Proxmox web UI → your node → **>_ Shell**, paste this with your address and username filled in:
```bash
export WL_DOMAIN=music.example.com WL_ADMIN=yourname WL_DEFAULTS=1; bash -c "$(curl -fsSL https://raw.githubusercontent.com/max5038/wavelength-web/main/deploy/proxmox-install.sh)"
```
It asks for your admin password (twice), creates the container with the defaults (next free ID, `local-lvm` or
your first container storage, bridge `vmbr0`) and partway through shows a **Cloudflare link**: open it, sign in, pick
your domain, and it finishes by itself. Leave out `WL_DEFAULTS=1` to choose the container ID, storage and bridge, or
set them directly with `WL_CTID=…`, `WL_STORAGE=…`, `WL_BRIDGE=…`.

## No domain yet?
Run it with `WL_DOMAIN=later` (or just press Enter when it asks for the address). Wavelength is then installed and
running at `http://CONTAINER-IP:3000` on your home network. When your domain shows **Active** on Cloudflare,
connect it with one command on the Proxmox host:
```bash
pct exec CTID -- /usr/local/bin/wavelength-tunnel music.yourdomain.com
```
(It shows the Cloudflare link, then sets up the tunnel and the DNS record. Run it again any time to change the address.)

## Afterwards
| | |
|---|---|
| Open | `https://music.yourdomain.com` (also `http://CONTAINER-IP:3000` at home) |
| Invite people | avatar menu → **Invite** (sign-ups are invite-only) |
| Connect / change the domain | `pct exec CTID -- /usr/local/bin/wavelength-tunnel music.yourdomain.com` |
| Update | `pct exec CTID -- /usr/local/bin/wavelength-update` |
| Logs | `pct exec CTID -- journalctl -u wavelength -f` |
| Audio check | `pct exec CTID -- bash -c 'cd /opt/wavelength && npm run doctor'` |
| Data (accounts, libraries) | `/var/lib/wavelength` in the container: include the container in your Proxmox backups |
