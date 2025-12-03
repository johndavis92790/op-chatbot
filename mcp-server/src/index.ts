#!/usr/bin/env node
/**
 * ObservePoint MCP Server
 * Provides tools for analytics professionals to interact with ObservePoint data
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { ObservePointClient, GridResponse } from "./observepoint-client.js";

// Get API key from environment
const API_KEY = process.env.OBSERVEPOINT_API_KEY;

if (!API_KEY) {
  console.error("Error: OBSERVEPOINT_API_KEY environment variable is required");
  process.exit(1);
}

const client = new ObservePointClient({ apiKey: API_KEY });

// Helper to format grid response as readable text
function formatGridResponse(response: GridResponse): string {
  const headers = response.metadata.headers.map((h) => h.column.columnId);
  const rows = response.rows;

  if (rows.length === 0) {
    return "No results found.";
  }

  let output = `Found ${response.metadata.pagination.totalCount} total results (showing ${rows.length}):\n\n`;

  rows.forEach((row, index) => {
    output += `--- Result ${index + 1} ---\n`;
    headers.forEach((header, i) => {
      const value = row[i];
      const displayValue =
        value === null || value === undefined
          ? "N/A"
          : Array.isArray(value)
            ? JSON.stringify(value)
            : String(value);
      output += `${header}: ${displayValue}\n`;
    });
    output += "\n";
  });

  return output;
}

// Define all tools
const tools: Tool[] = [
  {
    name: "get_recent_audit_runs",
    description:
      "Get the most recent audit runs across all audits. Shows audit name, status, score, pages audited, and timing. Use this to check the health of your audits.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 20)",
        },
      },
    },
  },
  {
    name: "list_audits",
    description:
      "List all configured web audits in your ObservePoint account. Shows audit names, IDs, and configurations.",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "number",
          description: "Page number for pagination (default: 0)",
        },
        size: {
          type: "number",
          description: "Number of results per page (default: 50)",
        },
      },
    },
  },
  {
    name: "get_audit_details",
    description:
      "Get detailed information about a specific audit by its ID, including configuration and settings.",
    inputSchema: {
      type: "object",
      properties: {
        auditId: {
          type: "number",
          description: "The ID of the audit to retrieve",
        },
      },
      required: ["auditId"],
    },
  },
  {
    name: "run_audit",
    description:
      "Trigger an audit to run immediately. Use this when you need to run an audit outside of its normal schedule.",
    inputSchema: {
      type: "object",
      properties: {
        auditId: {
          type: "number",
          description: "The ID of the audit to run",
        },
      },
      required: ["auditId"],
    },
  },
  {
    name: "get_journey_statuses",
    description:
      "Get the status of recent web journey runs. Shows journey name, status, action count, and any failures. Use this to monitor your journey tests.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 20)",
        },
      },
    },
  },
  {
    name: "list_journeys",
    description:
      "List all configured web journeys in your ObservePoint account.",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "number",
          description: "Page number for pagination (default: 0)",
        },
        size: {
          type: "number",
          description: "Number of results per page (default: 50)",
        },
      },
    },
  },
  {
    name: "run_journey",
    description:
      "Trigger a web journey to run immediately. Use this when you need to test a journey outside of its normal schedule.",
    inputSchema: {
      type: "object",
      properties: {
        journeyId: {
          type: "number",
          description: "The ID of the journey to run",
        },
      },
      required: ["journeyId"],
    },
  },
  {
    name: "get_tag_inventory",
    description:
      "Get an inventory of all tags (like Google Analytics, Adobe Analytics, GTM, Facebook Pixel, etc.) found across your audited pages. Optionally filter by domain.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        domain: {
          type: "string",
          description:
            "Optional domain to filter results (e.g., 'example.com')",
        },
      },
    },
  },
  {
    name: "get_tags_by_category",
    description:
      "Get tags grouped by their category (Analytics, Advertising, Social, etc.). Useful for understanding your tag ecosystem.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
      },
    },
  },
  {
    name: "get_cookie_inventory",
    description:
      "Get an inventory of all cookies found across your audited pages. Shows cookie name, domain, security settings, and expiration. Useful for privacy compliance audits.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        domain: {
          type: "string",
          description:
            "Optional domain to filter results (e.g., 'example.com')",
        },
      },
    },
  },
  {
    name: "get_popular_cookies",
    description:
      "Get the most common cookies found across your audited pages, sorted by how many pages they appear on.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 50)",
        },
      },
    },
  },
  {
    name: "get_accessibility_issues",
    description:
      "Get accessibility issues found during audits. Can filter by severity (critical, serious, moderate, minor). Useful for WCAG compliance.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        severity: {
          type: "string",
          description:
            "Optional severity filter: 'critical', 'serious', 'moderate', or 'minor'",
        },
      },
    },
  },
  {
    name: "get_rule_results",
    description:
      "Get results from tag and variable validation rules. Can filter by status (pass/fail). Use this to check if your analytics implementation meets your standards.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        status: {
          type: "string",
          description: "Optional status filter: 'pass' or 'fail'",
        },
      },
    },
  },
  {
    name: "get_triggered_alerts",
    description:
      "Get alerts that have been triggered based on your alert configurations. Shows what conditions triggered and when.",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "number",
          description: "Page number for pagination (default: 0)",
        },
        size: {
          type: "number",
          description: "Number of results per page (default: 50)",
        },
      },
    },
  },
  {
    name: "get_audited_pages",
    description:
      "Get information about pages that have been audited, including page title, URL, load time, and tag/cookie counts.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        domain: {
          type: "string",
          description:
            "Optional domain to filter results (e.g., 'example.com')",
        },
      },
    },
  },
  {
    name: "get_network_requests",
    description:
      "Get network requests captured during audits. Shows request URL, method, status code, and content type. Useful for debugging and third-party analysis.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 100)",
        },
        domain: {
          type: "string",
          description:
            "Optional domain to filter requests (e.g., 'google-analytics.com')",
        },
      },
    },
  },
  {
    name: "list_folders",
    description:
      "List all folders in your ObservePoint account. Folders are used to organize audits and journeys.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_account_usage",
    description:
      "Get your ObservePoint account usage statistics, including page credits used and remaining.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "query_grid",
    description:
      "Advanced: Execute a custom Grid API query for flexible data retrieval. Specify entity type, columns, and optional filters.",
    inputSchema: {
      type: "object",
      properties: {
        entity: {
          type: "string",
          description:
            "Entity type to query: 'web-audit-runs', 'web-journey-runs', 'pages', 'cookies', 'tags', 'accessibility-issues', 'links', 'tag-variables', 'network-requests', 'console-logs', 'rule-results'",
        },
        columns: {
          type: "array",
          items: { type: "string" },
          description: "Array of column IDs to retrieve",
        },
        limit: {
          type: "number",
          description: "Maximum number of results (default: 100)",
        },
      },
      required: ["entity", "columns"],
    },
  },
  {
    name: "get_grid_schema",
    description:
      "Get the schema for a Grid API entity, showing all available columns and their types. Use this to discover what data is available.",
    inputSchema: {
      type: "object",
      properties: {
        entity: {
          type: "string",
          description:
            "Entity type: 'web-audit-runs', 'web-journey-runs', 'pages', 'cookies', 'tags', 'accessibility-issues', 'links', 'tag-variables', 'network-requests', 'console-logs', 'rule-results'",
        },
      },
      required: ["entity"],
    },
  },
];

// Create server
const server = new Server(
  {
    name: "observepoint-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "get_recent_audit_runs": {
        const limit = (args?.limit as number) || 20;
        const response = await client.getRecentAuditRuns(limit);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "list_audits": {
        const page = (args?.page as number) || 0;
        const size = (args?.size as number) || 50;
        const response = await client.listAudits(page, size);
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "get_audit_details": {
        const auditId = args?.auditId as number;
        if (!auditId) throw new Error("auditId is required");
        const response = await client.getAudit(auditId);
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "run_audit": {
        const auditId = args?.auditId as number;
        if (!auditId) throw new Error("auditId is required");
        const response = await client.runAudit(auditId);
        return {
          content: [
            {
              type: "text",
              text: `Audit ${auditId} has been triggered to run.\n${JSON.stringify(response, null, 2)}`,
            },
          ],
        };
      }

      case "get_journey_statuses": {
        const limit = (args?.limit as number) || 20;
        const response = await client.getJourneyStatuses(limit);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "list_journeys": {
        const page = (args?.page as number) || 0;
        const size = (args?.size as number) || 50;
        const response = await client.listJourneys(page, size);
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "run_journey": {
        const journeyId = args?.journeyId as number;
        if (!journeyId) throw new Error("journeyId is required");
        const response = await client.runJourney(journeyId);
        return {
          content: [
            {
              type: "text",
              text: `Journey ${journeyId} has been triggered to run.\n${JSON.stringify(response, null, 2)}`,
            },
          ],
        };
      }

      case "get_tag_inventory": {
        const limit = (args?.limit as number) || 100;
        const domain = args?.domain as string | undefined;
        const response = await client.getTagInventory(limit, domain);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_tags_by_category": {
        const limit = (args?.limit as number) || 100;
        const response = await client.getTagsByCategory(limit);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_cookie_inventory": {
        const limit = (args?.limit as number) || 100;
        const domain = args?.domain as string | undefined;
        const response = await client.getCookieInventory(limit, domain);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_popular_cookies": {
        const limit = (args?.limit as number) || 50;
        const response = await client.getPopularCookies(limit);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_accessibility_issues": {
        const limit = (args?.limit as number) || 100;
        const severity = args?.severity as string | undefined;
        const response = await client.getAccessibilityIssues(limit, severity);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_rule_results": {
        const limit = (args?.limit as number) || 100;
        const status = args?.status as "pass" | "fail" | undefined;
        const response = await client.getRuleResults(limit, status);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_triggered_alerts": {
        const page = (args?.page as number) || 0;
        const size = (args?.size as number) || 50;
        const response = await client.getTriggeredAlerts(page, size);
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "get_audited_pages": {
        const limit = (args?.limit as number) || 100;
        const domain = args?.domain as string | undefined;
        const response = await client.getAuditedPages(limit, domain);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_network_requests": {
        const limit = (args?.limit as number) || 100;
        const domain = args?.domain as string | undefined;
        const response = await client.getNetworkRequests(limit, domain);
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "list_folders": {
        const response = await client.listFolders();
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "get_account_usage": {
        const response = await client.getAccountUsage();
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      case "query_grid": {
        const entity = args?.entity as string;
        const columns = args?.columns as string[];
        const limit = (args?.limit as number) || 100;
        if (!entity || !columns) {
          throw new Error("entity and columns are required");
        }
        const response = await client.queryGrid(
          entity,
          columns,
          undefined,
          undefined,
          0,
          limit
        );
        return {
          content: [{ type: "text", text: formatGridResponse(response) }],
        };
      }

      case "get_grid_schema": {
        const entity = args?.entity as string;
        if (!entity) throw new Error("entity is required");
        const response = await client.getGridSchema(entity);
        return {
          content: [
            { type: "text", text: JSON.stringify(response, null, 2) },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      content: [{ type: "text", text: `Error: ${errorMessage}` }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("ObservePoint MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
