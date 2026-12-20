# 3 AM Brain Static — Interactive HTML5 Canvas & Web Audio Experience

An interactive client-side visual and audio web application built with zero frontend frameworks—combining a custom HTML5 Canvas rendering engine, procedural Web Audio API soundscapes, interactive X-Ray secret discovery, and containerized Nginx delivery.

**Live Production Demo:** [3am.dev4.top](https://3am.dev4.top)

## Highlights
- **Zero-Dependency Vanilla Architecture:** Pure HTML5 Canvas (`public/engine.js`), Web Audio API, and modular ES JavaScript (`public/app.js`, `public/artworks.js`) with instant load times and **0% server-side rendering CPU**.
- **Custom Interactive Canvas Engine:** Multi-layer artwork rendering, interactive brush/X-ray inspection, hidden detail tracking, and responsive touch/desktop controls.
- **Containerized Static Delivery:** Minimal Nginx Alpine container (`Dockerfile`, `nginx.conf`, `docker-compose.yml`) with caching headers and gzip compression.

## Quick Start
```bash
docker compose up -d --build
# Open http://localhost:8080 (or the port mapped in docker-compose.yml)
```

Or serve `public/` directly with any static HTTP server:
```bash
python3 -m http.server 8000 --directory public
```

## License
MIT
