#!/usr/bin/env node

/**
 * SnapAPI MCP Server
 *
 * Exposes SnapAPI (https://snapapi.pics) as MCP tools so Claude Desktop,
 * Cursor, Windsurf, and any other MCP client can take screenshots and
 * scrape web content directly from the AI assistant.
 *
 * Tools:
 *   screenshot - Capture a screenshot of any URL
 *   scrape     - Scrape web content as clean markdown
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";

const SNAPAPI_BASE_URL = "https://api.snapapi.pics/v1";

// Get API key from environment variable
const API_KEY = process.env.SNAPAPI_KEY;

if (!API_KEY) {
  console.error(
    "Error: SNAPAPI_KEY environment variable is required.\n" +
      "Get your free API key at https://snapapi.pics/dashboard\n" +
      "Then set it: export SNAPAPI_KEY=sk_live_..."
  );
  process.exit(1);
}

// ─── Helper ─────────────────────────────────────────────────────────────────

async function snapapiRequest(
  endpoint: string,
  body: Record<string, unknown>
): Promise<Response> {
  const response = await fetch(`${SNAPAPI_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "X-Api-Key": API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return response;
}

// ─── Server setup ────────────────────────────────────────────────────────────

const server = new Server(
  {
    name: "snapapi-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// ─── List tools ──────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "screenshot",
      description:
        "Capture a screenshot of any website. Returns the screenshot as an inline image. " +
        "Useful for visually inspecting web pages, checking designs, or capturing content.",
      inputSchema: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description:
              "The URL to screenshot. Must include protocol (https://).",
          },
          width: {
            type: "number",
            description: "Viewport width in pixels (100–3840). Default: 1280.",
          },
          height: {
            type: "number",
            description: "Viewport height in pixels (100–2160). Default: 800.",
          },
          format: {
            type: "string",
            enum: ["png", "jpeg", "webp"],
            description: "Output image format. Default: png.",
          },
          full_page: {
            type: "boolean",
            description:
              "Capture the full scrollable page instead of just the viewport. Default: false.",
          },
          delay: {
            type: "number",
            description:
              "Milliseconds to wait after page load before capturing (0–30000). Useful for animated pages.",
          },
          dark_mode: {
            type: "boolean",
            description: "Enable dark mode (prefers-color-scheme: dark).",
          },
          block_ads: {
            type: "boolean",
            description: "Block advertisements before capturing.",
          },
        },
        required: ["url"],
      },
    },
    {
      name: "scrape",
      description:
        "Scrape a web page and return its content as clean markdown. " +
        "Great for extracting article text, documentation, or any web content for analysis.",
      inputSchema: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description:
              "The URL to scrape. Must include protocol (https://).",
          },
          wait_for_selector: {
            type: "string",
            description:
              "CSS selector to wait for before scraping (useful for SPAs).",
          },
          premium_proxy: {
            type: "boolean",
            description:
              "Use a residential proxy — helps with geo-restricted or bot-protected sites.",
          },
        },
        required: ["url"],
      },
    },
  ],
}));

// ─── Call tools ──────────────────────────────────────────────────────────────

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (!args) {
    throw new McpError(ErrorCode.InvalidParams, "No arguments provided");
  }

  // ── screenshot ──────────────────────────────────────────────────────────
  if (name === "screenshot") {
    const url = args.url as string;
    if (!url) {
      throw new McpError(ErrorCode.InvalidParams, "url is required");
    }

    const body: Record<string, unknown> = {
      url,
      responseType: "json", // Get base64 + metadata back
      format: (args.format as string) ?? "png",
      width: (args.width as number) ?? 1280,
      height: (args.height as number) ?? 800,
      fullPage: (args.full_page as boolean) ?? false,
    };

    if (args.delay !== undefined) body.delay = args.delay;
    if (args.dark_mode !== undefined) body.darkMode = args.dark_mode;
    if (args.block_ads !== undefined) body.blockAds = args.block_ads;

    let response: Response;
    try {
      response = await snapapiRequest("/screenshot", body);
    } catch (err) {
      throw new McpError(
        ErrorCode.InternalError,
        `Network error: ${(err as Error).message}`
      );
    }

    if (!response.ok) {
      const text = await response.text();
      let message = `SnapAPI error ${response.status}`;
      try {
        const json = JSON.parse(text);
        message = json.message ?? message;
      } catch {
        // ignore
      }
      throw new McpError(ErrorCode.InternalError, message);
    }

    const json = (await response.json()) as {
      data?: string;
      base64?: string;
      url?: string;
      format?: string;
      width?: number;
      height?: number;
    };

    // The JSON response may have base64 data in `data` or `base64` field
    const base64Data = json.data ?? json.base64;
    const format = (json.format ?? (args.format as string) ?? "png") as string;
    const mimeMap: Record<string, string> = {
      png: "image/png",
      jpeg: "image/jpeg",
      jpg: "image/jpeg",
      webp: "image/webp",
    };
    const mimeType = mimeMap[format] ?? "image/png";

    if (base64Data) {
      // Strip data URI prefix if present
      const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, "");
      return {
        content: [
          {
            type: "image",
            data: cleanBase64,
            mimeType,
          },
          {
            type: "text",
            text: `Screenshot captured: ${url}${json.width ? ` (${json.width}×${json.height})` : ""}`,
          },
        ],
      };
    }

    // Fallback: if no base64, report the URL if available
    if (json.url) {
      return {
        content: [
          {
            type: "text",
            text: `Screenshot URL: ${json.url}`,
          },
        ],
      };
    }

    throw new McpError(
      ErrorCode.InternalError,
      "Unexpected response format from SnapAPI"
    );
  }

  // ── scrape ──────────────────────────────────────────────────────────────
  if (name === "scrape") {
    const url = args.url as string;
    if (!url) {
      throw new McpError(ErrorCode.InvalidParams, "url is required");
    }

    const body: Record<string, unknown> = {
      url,
      format: "markdown",
    };

    if (args.wait_for_selector !== undefined)
      body.waitForSelector = args.wait_for_selector;
    if (args.premium_proxy !== undefined)
      body.premiumProxy = args.premium_proxy;

    let response: Response;
    try {
      response = await snapapiRequest("/scrape", body);
    } catch (err) {
      throw new McpError(
        ErrorCode.InternalError,
        `Network error: ${(err as Error).message}`
      );
    }

    if (!response.ok) {
      const text = await response.text();
      let message = `SnapAPI error ${response.status}`;
      try {
        const json = JSON.parse(text);
        message = json.message ?? message;
      } catch {
        // ignore
      }
      throw new McpError(ErrorCode.InternalError, message);
    }

    const contentType = response.headers.get("content-type") ?? "";

    let markdownText: string;
    if (contentType.includes("application/json")) {
      const json = (await response.json()) as {
        content?: string;
        markdown?: string;
        text?: string;
      };
      markdownText = json.content ?? json.markdown ?? json.text ?? "";
    } else {
      markdownText = await response.text();
    }

    return {
      content: [
        {
          type: "text",
          text: markdownText || `Content scraped from ${url} (empty response)`,
        },
      ],
    };
  }

  throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
});

// ─── Start ───────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Server is ready (stdio transport — no port to log)
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
