import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { VulnerabilityRegistry } from "./models/storage.js";
import { TOOLS } from "./tools/toolDefinitions.js";

const server = new Server({
  name: "vulnerability-registry",
  version: "1.0.0",
});

let registry: VulnerabilityRegistry;

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const toolName = request.params.name;
  const args = request.params.arguments;

  switch (toolName) {
    case "get_vulnerabilities_by_severity": {
      if (!args?.severity) {
        process.stderr.write(
          "Missing severity argument for get_vulnerabilities_by_severity",
        );
        return {
          content: [{ type: "text", text: "Error: Missing severity argument" }],
        };
      }
      const results = registry.getVulnerabilitiesBySeverity(
        args.severity as string,
      );
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "get_vendor_vulnerabilities": {
      if (!args?.vendor_id) {
        process.stderr.write(
          "Missing vendor_id argument for get_vendor_vulnerabilities",
        );
        return {
          content: [
            { type: "text", text: "Error: Missing vendor_id argument" },
          ],
        };
      }
      const results = registry.getVulnerabilitiesByVendor(
        args.vendor_id as string,
      );
      const vendor = registry.getVendorById(args.vendor_id as string);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ vendor, vulnerabilities: results }),
          },
        ],
      };
    }
    case "get_vulnerabilities_by_cve_id": {
      if (!args?.cve_id) {
        process.stderr.write(
          "Missing cve_id argument for get_vulnerabilities_by_cve_id",
        );
        return {
          content: [{ type: "text", text: "Error: Missing cve_id argument" }],
        };
      }
      const results = registry.getVulnerabilityByCveId(args.cve_id as string);
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "get_unpatched_vulnerabilities": {
      const results = registry.getUnpatchedVulnerabilities();
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "search_vulnerabilities_by_title": {
      if (!args?.query) {
        process.stderr.write(
          "Missing query argument for search_vulnerabilities_by_title",
        );
        return {
          content: [{ type: "text", text: "Error: Missing query argument" }],
        };
      }
      const results = registry.searchVulnerabilitiesByTitle(
        args.query as string,
      );
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "get_all_vendors": {
      const results = registry.getAllVendors();
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "search_vendors_by_name": {
      if (!args?.query) {
        process.stderr.write(
          "Missing query argument for search_vendors_by_name",
        );
        return {
          content: [{ type: "text", text: "Error: Missing query argument" }],
        };
      }
      const results = registry.searchVendorsByName(args.query as string);
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    case "get_vulnerabilities_by_date_range": {
      const results = registry.getVulnerabilitiesByDateRange(
        args?.startDate as string,
        args?.endDate as string,
      );
      return { content: [{ type: "text", text: JSON.stringify(results) }] };
    }
    default:
      process.stderr.write(`Unknown tool called: ${toolName}`);
      return {
        content: [{ type: "text", text: `Error: Unknown tool ${toolName}` }],
      };
  }
});

async function main() {
  process.stderr.write("Initializing Vulnerability Registry...\n");

  registry = await VulnerabilityRegistry.create(
    "./data/vendors.db",
    "./data/vulnerabilities.db",
  );

  process.stderr.write("Vulnerability Registry initialized with data:\n");

  const transport = new StdioServerTransport();

  process.stderr.write("Starting server...\n");
  await server.connect(transport);
  process.stderr.write("Server is running and ready to accept requests\n");
}

main().catch((err) => {
  process.stderr.write(`Fatal error: ${err}\n`);
  process.exit(1);
});
