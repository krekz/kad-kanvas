# Expose kad-kanvas with a Cloudflare Tunnel

This guide uses the Cloudflare dashboard. You create the tunnel there,
run `cloudflared` with the token it gives you, and publish one hostname.
It works the same on a home server and on a VPS. No open ports are
needed. No reverse proxy config is needed.

Use this guide when your domain is on Cloudflare DNS. If it is not, move
the zone first. In the Cloudflare dashboard select Add a site. Then
follow the nameserver change at your registrar.

## Table of Contents

- [Requirements](#requirements)
- [Step 1. Create the tunnel](#step-1-create-the-tunnel)
- [Step 2. Install and run the connector](#step-2-install-and-run-the-connector)
- [Step 3. Publish the hostname](#step-3-publish-the-hostname)
- [Step 4. Point the app at the hostname](#step-4-point-the-app-at-the-hostname)
- [Step 5. Test](#step-5-test)
- [Which Service URL do I use](#which-service-url-do-i-use)
- [Remove it](#remove-it)
- [Troubleshooting](#troubleshooting)
- [References](#references)

## Requirements

- A Cloudflare account and a domain on Cloudflare DNS
- kad-kanvas already running. See [home-server.md](home-server.md) for a
  home machine or [vps.md](vps.md) for a VPS.
- Outbound access to Cloudflare on port 7844 if your firewall is strict.
  Most home routers and VPS firewalls allow port 7844 by default.

## Step 1. Create the tunnel

Official walkthrough:
[Get started](https://developers.cloudflare.com/tunnel/get-started/).

1. Go to [Networking > Tunnels](https://dash.cloudflare.com/?to=/:account/tunnels)
   in the Cloudflare dashboard.
2. Select **Create Tunnel**.
3. Name it `kad-kanvas`, then **Create Tunnel**.
4. Under **Setup Environment**, pick the OS and architecture of the
   machine running `cloudflared`.
5. Copy the install commands under **Install and Run**. They include your
   tunnel token. Treat the token like a password.

Do not close that tab. You need the token in Step 2.

## Step 2. Install and run the connector

Pick one way to run `cloudflared`. The dashboard sends the route to the
connector. You do not write a `config.yml`.

### Option A. Host install

Run the commands the dashboard gave you. Linux example:

```bash
sudo cloudflared service install <TUNNEL_TOKEN>
```

This installs `cloudflared` and registers it as a service. It starts now
and comes back after a reboot.

macOS: `sudo cloudflared service install <TUNNEL_TOKEN>` installs a
launch agent instead.

### Option B. Docker connector

Run the connector in Docker with the same token:

```bash
docker run -d --restart unless-stopped --name kad-kanvas-tunnel \
  cloudflare/cloudflared:latest tunnel --no-autoupdate run --token <TUNNEL_TOKEN>
```

The connector talks to the host. The published Service URL in Step 3
depends on where the connector can reach the app from. See
[Which Service URL do I use](#which-service-url-do-i-use).

## Step 3. Publish the hostname

1. In the dashboard, open your `kad-kanvas` tunnel.
2. Under **Routes**, select **Add route**.
3. Select **Published application**.
4. Hostname: pick your zone and enter `kad`. The public URL becomes
   `https://kad.example.com`.
5. Service URL: use the value for your setup from the table below.
6. Select **Add route**.

Cloudflare creates the DNS record. You do not write a CNAME by hand.

## Step 4. Point the app at the hostname

Set the public URL in `.env` to the hostname you just published:

```bash
BETTER_AUTH_URL=https://kad.example.com
docker compose up -d --force-recreate kad-kanvas
```

## Step 5. Test

1. Open `https://kad.example.com`. The login page should load.
2. Test from your phone with Wi-Fi off. Home Wi-Fi can mask tunnel
   problems.
3. Create a card and open its public `/c/your-slug` link.

The tunnel shows `Healthy` on the Tunnels page once the connector is
connected.

## Which Service URL do I use

The connector runs somewhere. The app runs somewhere. The Service URL is
where the connector reaches the app.

| Connector runs                     | App runs                                      | Service URL                        |
| ---------------------------------- | --------------------------------------------- | ---------------------------------- |
| On the host                        | kad-kanvas Compose on the same host           | `http://localhost:3100`            |
| In Docker (`--network host`)       | kad-kanvas Compose on the same host           | `http://localhost:3100`            |
| In Docker (default bridge network) | kad-kanvas Compose on the same host           | `http://host.docker.internal:3100` |
| In Docker (default bridge network) | Another container on the same Compose network | `http://kad-kanvas:3100`           |

The Compose app already maps `host.docker.internal` to the host
gateway. The Docker connector needs the same host mapping on Linux:

```bash
docker run -d --restart unless-stopped --name kad-kanvas-tunnel \
  --add-host host.docker.internal:host-gateway \
  cloudflare/cloudflared:latest tunnel --no-autoupdate run --token <TUNNEL_TOKEN>
```

If the hostname loads a Cloudflare 502, the connector cannot reach the
Service URL. Fix the table value. Inside a default bridge container,
`localhost` is the connector container itself. It is not your app.

## Remove it

Do this in the dashboard. There are no files to delete.

1. Stop the connector: `sudo cloudflared service uninstall`, or
   `docker rm -f kad-kanvas-tunnel`.
2. In the tunnel page, delete the published route for
   `kad.example.com`. The DNS record is removed with it.
3. Delete the tunnel itself from **Networking > Tunnels**.

Then set `BETTER_AUTH_URL` back to wherever the app is reachable and
recreate it.

## Troubleshooting

| Symptom                                    | Fix                                                                                                                                                  |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tunnel shows `Down` in the dashboard       | The connector is not running or cannot reach Cloudflare. Check the service or container logs first.                                                  |
| Hostname shows Cloudflare 502              | Wrong Service URL. Use the table above. Docker bridge connector needs `http://host.docker.internal:3100`, not `localhost`.                           |
| Hostname shows 404 from Cloudflare         | No published route matches the hostname. Add it under Routes.                                                                                        |
| `INVALID_ORIGIN` after publishing          | `BETTER_AUTH_URL` does not match the browser URL. Set it to the published hostname and recreate the app.                                             |
| Works on LAN, dead from outside            | The connector died. Restart the service or container. On a home server, confirm the machine never slept. See [home-server.md](home-server.md).       |
| Tunnel was fine, then broke after a reboot | The connector is not installed as a service. Use `cloudflared service install <TUNNEL_TOKEN>` on the host, or `--restart unless-stopped` for Docker. |

## References

- Home server: see [`docs/guides/self-hosted/home-server.md`](home-server.md)
- Public VPS: see [`docs/guides/self-hosted/vps.md`](vps.md)
- Vercel deployment: see [`docs/guides/vercel`](../vercel/README.md)
- [Image storage](../../storage.md)
- [Cloudflare Tunnel get started](https://developers.cloudflare.com/tunnel/get-started/)
