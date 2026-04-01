# SnapAPI MCP Server

[![npm version](https://img.shields.io/npm/v/@snapapi/mcp-server)](https://www.npmjs.com/package/@snapapi/mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Take screenshots of any website and scrape web content as markdown — directly from Claude, Cursor, Windsurf, or any MCP client.

Powered by **[SnapAPI](https://snapapi.pics)** — a developer-first screenshot & web scraping API built on Playwright with residential proxies, ad blocking, and cookie banner dismissal out of the box.

## 🚀 Quick Start

**Get your free API key** at [snapapi.pics/dashboard](https://snapapi.pics/dashboard) (200 requests/month free, no credit card required).

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "snapapi": {
      "command": "npx",
      "args": ["-y", "@snapapi/mcp-server"],
      "env": {
        "SNAPAPI_KEY": "sk_live_your_api_key_here"
      }
    }
  }
}
```

### Cursor / Windsurf

Add to your MCP config (`.cursor/mcp.json` or `.windsurf/mcp.json`):

```json
{
  "mcpServers": {
    "snapapi": {
      "command": "npx",
      "args": ["-y", "@snapapi/mcp-server"],
      "env": {
        "SNAPAPI_KEY": "sk_live_your_api_key_here"
      }
    }
  }
}
```

## 🛠 Tools

### `screenshot`

Capture a screenshot of any website. Returns the screenshot as an **inline image** visible directly in your AI assistant.

**Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `url` | string | required | Target URL (must include `https://`) |
| `width` | number | `1280` | Viewport width in pixels (100–3840) |
| `height` | number | `800` | Viewport height in pixels (100–2160) |
| `format` | string | `"png"` | Output format: `png`, `jpeg`, or `webp` |
| `full_page` | boolean | `false` | Capture full scrollable page |
| `delay` | number | `0` | Wait ms after load before capturing |
| `dark_mode` | boolean | `false` | Enable dark mode |
| `block_ads` | boolean | `false` | Block advertisements |

**Example prompts:**
- *"Take a screenshot of https://news.ycombinator.com"*
- *"Screenshot https://github.com with full_page enabled"*
- *"Take a dark mode screenshot of https://vercel.com"*

---

### `scrape`

Scrape a web page and return its content as **clean markdown** — perfect for feeding into analysis or summarization.

**Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `url` | string | required | Target URL (must include `https://`) |
| `wait_for_selector` | string | — | CSS selector to wait for (useful for SPAs) |
| `premium_proxy` | boolean | `false` | Use residential proxy for bot-protected sites |

**Example prompts:**
- *"Scrape https://example.com and summarize the content"*
- *"Get the content from https://docs.anthropic.com/en/docs/intro"*

## ⚙️ Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `SNAPAPI_KEY` | ✅ | Your SnapAPI key — get one free at [snapapi.pics/dashboard](https://snapapi.pics/dashboard) |

## 📦 Manual Installation

If you prefer a global install instead of `npx`:

```bash
npm install -g @snapapi/mcp-server
```

Then use `snapapi-mcp` as the command in your MCP config.

## 🔗 Links

- **SnapAPI Website:** https://snapapi.pics
- **API Documentation:** https://snapapi.pics/docs
- **Dashboard & API Keys:** https://snapapi.pics/dashboard
- **GitHub:** https://github.com/Sleywill/snapapi-mcp-server
- **npm:** https://www.npmjs.com/package/@snapapi/mcp-server

## 📄 License

MIT © [SnapAPI](https://snapapi.pics)
