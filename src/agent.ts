import "dotenv/config";
import Groq from "groq-sdk";
import * as readline from "readline";
import { VulnerabilityRegistry } from "./models/storage.js";
import { TOOLS } from "./tools/toolDefinitions.js";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

function toGroqTools() {
  return TOOLS.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    },
  }));
}

function executeTool(
  name: string,
  args: any,
  registry: VulnerabilityRegistry,
): string {
  switch (name) {
    case "get_vulnerabilities_by_severity": {
      if (!args?.severity) {
        return "Error: Missing severity argument";
      }
      const results = registry.getVulnerabilitiesBySeverity(
        args.severity as string,
      );
      return JSON.stringify(results);
    }
    case "get_vendor_vulnerabilities": {
      if (!args?.vendor_id) {
        return "Error: Missing vendor_id argument";
      }
      const results = registry.getVulnerabilitiesByVendor(
        args.vendor_id as string,
      );
      const vendor = registry.getVendorById(args.vendor_id as string);
      return JSON.stringify({ vendor, vulnerabilities: results });
    }
    case "get_vulnerabilities_by_cve_id": {
      if (!args?.cve_id) {
        return "Error: Missing cve_id argument";
      }
      const result = registry.getVulnerabilityByCveId(args.cve_id as string);
      return JSON.stringify(result);
    }
    case "get_unpatched_vulnerabilities": {
      const results = registry.getUnpatchedVulnerabilities();
      return JSON.stringify(results);
    }
    case "search_vulnerabilities_by_title": {
      if (!args?.query) {
        return "Error: Missing query argument";
      }
      const results = registry.searchVulnerabilitiesByTitle(
        args.query as string,
      );
      return JSON.stringify(results);
    }
    case "search_vendors_by_name": {
      if (!args?.query) {
        return "Error: Missing query argument";
      }
      const results = registry.searchVendorsByName(args.query as string);
      return JSON.stringify(results);
    }
    case "get_all_vendors": {
      const results = registry.getAllVendors();
      return JSON.stringify(results);
    }
    case "get_vulnerabilities_by_date_range": {
      const results = registry.getVulnerabilitiesByDateRange(
        args?.startDate as string,
        args?.endDate as string,
      );
      return JSON.stringify(results);
    }
    default:
      return `Error: Unknown tool ${name}`;
  }
}

async function runAgent(
  question: string,
  registry: VulnerabilityRegistry,
): Promise<string> {
  const messages: Groq.Chat.ChatCompletionMessageParam[] = [
    { role: "user", content: question },
  ];

  for (let i = 0; i < 10; i++) {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages,
      tools: toGroqTools(),
    });

    const choice = response.choices[0];
    if (!choice) return "No response from model";

    if (choice.finish_reason === "stop") {
      return choice.message.content ?? "No response";
    }

    if (choice.finish_reason === "tool_calls") {
      messages.push(choice.message);

      for (const tc of choice.message.tool_calls ?? []) {
        const args = JSON.parse(tc.function.arguments);
        const result = executeTool(tc.function.name, args, registry);
        messages.push({ role: "tool", tool_call_id: tc.id, content: result });
      }
    }
  }

  return "Agent exceeded maximum iterations";
}

async function main() {
  const registry = await VulnerabilityRegistry.create(
    "./data/vendors.db",
    "./data/vulnerabilities.db",
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (prompt: string): Promise<string> =>
    new Promise((resolve) => rl.question(prompt, resolve));

  console.log('Vulnerability Registry Agent. Type "exit" to quit.\n');

  while (true) {
    const question = await ask("You: ");
    if (question.trim().toLowerCase() === "exit") break;

    const answer = await runAgent(question, registry);
    console.log(`Agent: ${answer}\n`);
  }

  rl.close();
}

main().catch((err) => {
  process.stderr.write(`Fatal error: ${err}\n`);
  process.exit(1);
});
