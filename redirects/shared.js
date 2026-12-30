function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

function normalizeOriginUrl(rawUrl) {
  return String(rawUrl).replace(/\/+$/, "");
}

function buildCleanupServiceWorker(primary) {
  return `const PRIMARY_URL = ${JSON.stringify(primary)};

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    if ("caches" in self) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if (self.clients && typeof self.clients.claim === "function") {
      try {
        await self.clients.claim();
      } catch {}
    }
    const windowClients = self.clients
      ? await self.clients.matchAll({ type: "window" })
      : [];
    await self.registration.unregister();
    await Promise.allSettled(
      windowClients.map((client) => client.navigate(PRIMARY_URL))
    );
  })());
});
`;
}

function buildRedirectHtml(primaryTarget, backupTarget) {
  const escapedPrimary = escapeHtml(primaryTarget);
  const escapedBackup = escapeHtml(backupTarget);
  const primaryJson = safeJsonForScript(primaryTarget);
  const backupJson = safeJsonForScript(backupTarget);

  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="theme-color" content="#0b1120" />
    <meta name="robots" content="noindex, nofollow" />
    <title>網站已搬遷至新網址</title>
    <noscript>
      <meta http-equiv="refresh" content="5;url=${escapedPrimary}" />
    </noscript>
    <style>
      :root {
        color-scheme: dark;
        --bg: #0b1120;
        --card: #111827;
        --border: #334155;
        --text: #f8fafc;
        --muted: #cbd5e1;
        --primary-bg: #2563eb;
        --primary-hover: #1d4ed8;
        --primary-fg: #ffffff;
        --secondary-bg: #334155;
        --secondary-hover: #475569;
        --secondary-border: #475569;
        --secondary-fg: #f8fafc;
        --focus: #60a5fa;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100svh;
        display: grid;
        place-items: center;
        padding: 1.5rem;
        background-color: var(--bg);
        color: var(--text);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
          "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif;
        line-height: 1.6;
      }

      .card {
        width: 100%;
        max-width: 30rem;
        padding: 2rem;
        background-color: var(--card);
        border: 1px solid var(--border);
        border-radius: 1rem;
        text-align: center;
      }

      h1 {
        margin: 0 0 0.75rem;
        font-size: 1.5rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }

      p {
        margin: 0 0 1rem;
        color: var(--muted);
        font-size: 0.975rem;
      }

      #sec {
        font-variant-numeric: tabular-nums;
      }

      .progress {
        width: 100%;
        height: 0.375rem;
        margin: 0 0 1.5rem;
        background-color: var(--border);
        border-radius: 999px;
        overflow: hidden;
      }

      .progress-fill {
        width: 100%;
        height: 100%;
        background-color: var(--focus);
        border-radius: inherit;
        transform-origin: left center;
      }

      .progress-fill.is-paused {
        animation-play-state: paused;
      }

      @media (prefers-reduced-motion: no-preference) {
        .progress-fill {
          animation: countdown-bar 5s linear forwards;
        }
      }

      @keyframes countdown-bar {
        from {
          transform: scaleX(1);
        }
        to {
          transform: scaleX(0);
        }
      }

      .actions {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .btn {
        display: block;
        width: 100%;
        padding: 0.8rem 1.25rem;
        border-radius: 0.625rem;
        font-size: 0.975rem;
        font-weight: 600;
        text-decoration: none;
        border: 1px solid transparent;
        transition: background-color 150ms ease, border-color 150ms ease;
      }

      .btn:focus-visible {
        outline: 2px solid var(--focus);
        outline-offset: 2px;
      }

      .btn-primary {
        background-color: var(--primary-bg);
        color: var(--primary-fg);
      }

      .btn-primary:hover {
        background-color: var(--primary-hover);
      }

      .btn-secondary {
        background-color: var(--secondary-bg);
        border-color: var(--secondary-border);
        color: var(--secondary-fg);
      }

      .btn-secondary:hover {
        background-color: var(--secondary-hover);
      }

      @media (forced-colors: active) {
        .card,
        .btn,
        .progress {
          border: 1px solid ButtonText;
        }

        .progress-fill {
          background-color: Highlight;
        }
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>網站已搬遷至新網址</h1>
      <p>舊網址快取已自動清理，請更新書籤（<span id="sec">5</span> 秒後自動前往新主網址）：</p>
      <div class="progress" aria-hidden="true">
        <div id="progress-fill" class="progress-fill"></div>
      </div>
      <div class="actions">
        <a id="primary-link" class="btn btn-primary" href="${escapedPrimary}" rel="noopener">前往新主網址（推薦）</a>
        <a id="backup-link" class="btn btn-secondary" href="${escapedBackup}" rel="noopener">前往備用網址（.pages.dev）</a>
      </div>
    </main>
    <script>
      (() => {
        const hash = window.location.hash || "";
        const primaryUrl = ${primaryJson} + hash;
        const backupUrl = ${backupJson} + hash;

        const primaryLink = document.getElementById("primary-link");
        const backupLink = document.getElementById("backup-link");
        if (primaryLink) primaryLink.href = primaryUrl;
        if (backupLink) backupLink.href = backupUrl;

        try {
          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.getRegistrations().then((registrations) => {
              registrations.forEach((registration) => {
                registration.unregister().catch(() => {});
              });
            }).catch(() => {});
          }
          if ("caches" in window) {
            caches.keys().then((keys) => {
              keys.forEach((key) => {
                caches.delete(key).catch(() => {});
              });
            }).catch(() => {});
          }
        } catch {}

        const TOTAL_SECONDS = 5;
        let remaining = TOTAL_SECONDS;
        let timerId = null;

        const secEl = document.getElementById("sec");
        const progressFill = document.getElementById("progress-fill");
        const prefersReducedMotion =
          typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const updateReducedMotionProgress = (seconds) => {
          if (progressFill && prefersReducedMotion) {
            progressFill.style.transform =
              "scaleX(" + Math.max(0, seconds) / TOTAL_SECONDS + ")";
          }
        };

        const stopCountdown = () => {
          if (timerId !== null) {
            window.clearInterval(timerId);
            timerId = null;
          }
          if (progressFill) {
            progressFill.classList.add("is-paused");
          }
        };

        if (primaryLink) primaryLink.addEventListener("click", stopCountdown);
        if (backupLink) backupLink.addEventListener("click", stopCountdown);

        timerId = window.setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            stopCountdown();
            if (secEl) secEl.textContent = "0";
            updateReducedMotionProgress(0);
            window.location.replace(primaryUrl);
            return;
          }
          if (secEl) secEl.textContent = String(remaining);
          updateReducedMotionProgress(remaining);
        }, 1000);
      })();
    </script>
  </body>
</html>
`;
}

export function createRedirectHandler({ primary, backup }) {
  const normalizedPrimary = normalizeOriginUrl(primary);
  const normalizedBackup = normalizeOriginUrl(backup);
  const cleanupSwScript = buildCleanupServiceWorker(normalizedPrimary);

  return {
    async fetch(request) {
      const url = new URL(request.url);
      const isHead = request.method === "HEAD";

      if (url.pathname === "/sw.js") {
        return new Response(isHead ? null : cleanupSwScript, {
          status: 200,
          headers: {
            "content-type": "application/javascript; charset=utf-8",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
          },
        });
      }

      const safePath = url.pathname.startsWith("/")
        ? url.pathname
        : `/${url.pathname}`;
      const pathAndSearch = `${safePath}${url.search}`;
      const primaryTarget = `${normalizedPrimary}${pathAndSearch}`;
      const backupTarget = `${normalizedBackup}${pathAndSearch}`;
      const html = buildRedirectHtml(primaryTarget, backupTarget);

      return new Response(isHead ? null : html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "clear-site-data": '"cache", "storage"',
          "x-content-type-options": "nosniff",
        },
      });
    },
  };
}
