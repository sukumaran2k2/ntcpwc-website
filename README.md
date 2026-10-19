# NTCPWC Website

| Folder | What it is |
|---|---|
| `web/` | Public website — Next.js; content is read from the CMS |
| `cms/` | Strapi CMS — editors manage content at `/admin` |
| `deploy/` | Docker, reverse-proxy and backup setup — see [deploy/README.md](deploy/README.md) |

## Run locally

1. PostgreSQL (Docker): `docker run -d --name ntcpwc-pg -e POSTGRES_DB=ntcpwc_cms -e POSTGRES_USER=strapi -e POSTGRES_PASSWORD=strapi_dev -p 5432:5432 postgres:16-alpine`
2. CMS: `cd cms && npm install && npm run develop` → http://localhost:1337/admin
3. Website: `cd web && npm install && npm run dev` → http://localhost:3000

Settings live in `cms/.env` and `web/.env.local` (copy the `.example` files).
