export const TOOLS = [
  {
    name: "get_vulnerabilities_by_severity",
    description: "Get all vulnerabilities with a specific severity level",
    inputSchema: {
      type: "object",
      properties: {
        severity: {
          type: "string",
          description: "Severity level: critical, high, medium, or low",
        },
      },
      required: ["severity"],
    },
  },
  {
    name: "get_vendor_vulnerabilities",
    description:
      "Get details about a vendor and all vulnerabilities affecting them",
    inputSchema: {
      type: "object",
      properties: {
        vendor_id: {
          type: "string",
          description: "The vendor ID (e.g., V1, V2, V3)",
        },
      },
      required: ["vendor_id"],
    },
  },
  {
    name: "get_vulnerabilities_by_cve_id",
    description: "Get details about a specific vulnerability by its CVE ID",
    inputSchema: {
      type: "object",
      properties: {
        cve_id: {
          type: "string",
          description: "The CVE ID (e.g., CVE-2021-44228)",
        },
      },
      required: ["cve_id"],
    },
  },
  {
    name: "get_unpatched_vulnerabilities",
    description: "Get all vulnerabilities that have not been patched yet",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_vulnerabilities_by_title",
    description: "Search for vulnerabilities by keyword in their title",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Search term (e.g., Shell, Memory, Kernel, Apache, Log4j)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_all_vendors",
    description:
      "Get a list of all software vendors in the vulnerability registry",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_vendors_by_name",
    description:
      "Search for vendors by name. Use this when the user mentions a vendor by name (e.g. 'Microsoft', 'Apache') instead of by ID.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Vendor name or partial name to search for",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_vulnerabilities_by_date_range",
    description:
      "Get vulnerabilities published within a date range. Both dates are optional — omit startDate to get everything up to endDate, or omit endDate to get everything from startDate onwards.",
    inputSchema: {
      type: "object",
      properties: {
        startDate: {
          type: "string",
          description: "Start date in YYYY-MM-DD format (inclusive)",
        },
        endDate: {
          type: "string",
          description: "End date in YYYY-MM-DD format (inclusive)",
        },
      },
    },
  },
];
