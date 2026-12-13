# ── Étape 1 : dépendances de production ──────────────────────────────────────
FROM node:26-trixie-slim AS dependencies
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /usr/src/app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev --ignore-scripts && npm rebuild sharp

# ── Étape 2 : exécution (distroless, sans shell) ─────────────────────────────
FROM gcr.io/distroless/nodejs26-debian13 AS runtime
ENV NODE_ENV=production \
    HEALTH_PORT=3000
WORKDIR /usr/src/app
# UID 1000 : même propriétaire que l'utilisateur `node` des images officielles,
# il doit pouvoir écrire dans le dossier config/env monté (réécriture de config.json par /setup).
COPY --from=dependencies --chown=1000:1000 /usr/src/app/node_modules ./node_modules
COPY --chown=1000:1000 package.json ./package.json
COPY --chown=1000:1000 src ./src
COPY --chown=1000:1000 config/bvn.png config/faq.png config/rules.png ./config/
COPY --chown=1000:1000 config/commands ./config/commands
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/health/ready').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["src/index.js"]
