import { Vendor, Vulnerability } from "./types.js";
import { parseFile, parseLine } from "../parser/fileParser.js";

export class VulnerabilityRegistry {
  private vendors: Map<string, Vendor> = new Map();
  private vulnerabilities: Map<string, Vulnerability> = new Map();
  private vulnerabilitiesByVendor: Map<string, Vulnerability[]> = new Map();
  private vulnerabilitiesBySeverity: Map<string, Vulnerability[]> = new Map();
  private vulnerabilitiesByCveId: Map<string, Vulnerability> = new Map();

  private constructor() {}

  static async create(
    vendorPath: string,
    vulnPath: string,
  ): Promise<VulnerabilityRegistry> {
    const registry = new VulnerabilityRegistry();
    await registry.load(vendorPath, vulnPath);
    return registry;
  }

  async load(vendorPath: string, vulnPath: string): Promise<void> {
    const [vendorsResult, vulnerabilitiesResult] = await Promise.all([
      parseFile(vendorPath),
      parseFile(vulnPath),
    ]);

    vendorsResult.dataLines.forEach((line) => {
      const vendor = parseLine(line, vendorsResult.schema) as Vendor;

      if (vendor) {
        this.vendors.set(vendor.id, vendor as Vendor);
      }
    });

    vulnerabilitiesResult.dataLines.forEach((line) => {
      const vulnerability = parseLine(
        line,
        vulnerabilitiesResult.schema,
      ) as Vulnerability;

      if (vulnerability) {
        this.vulnerabilities.set(
          vulnerability.id,
          vulnerability as Vulnerability,
        );

        // Index by vendor
        if (!this.vulnerabilitiesByVendor.has(vulnerability.vendor_id)) {
          this.vulnerabilitiesByVendor.set(vulnerability.vendor_id, []);
        }
        this.vulnerabilitiesByVendor
          .get(vulnerability.vendor_id)
          ?.push(vulnerability as Vulnerability);

        // Index by severity
        if (!this.vulnerabilitiesBySeverity.has(vulnerability.severity)) {
          this.vulnerabilitiesBySeverity.set(vulnerability.severity, []);
        }
        this.vulnerabilitiesBySeverity
          .get(vulnerability.severity)
          ?.push(vulnerability as Vulnerability);

        // Index by CVE ID
        if (vulnerability.cve_id) {
          this.vulnerabilitiesByCveId.set(
            vulnerability.cve_id,
            vulnerability as Vulnerability,
          );
        }
      }
    });
  }

  getVendorById(id: string): Vendor | undefined {
    return this.vendors.get(id);
  }

  getVulnerabilitiesByVendor(vendorId: string): Vulnerability[] {
    return this.vulnerabilitiesByVendor.get(vendorId) || [];
  }

  getVulnerabilitiesBySeverity(severity: string): Vulnerability[] {
    return this.vulnerabilitiesBySeverity.get(severity) || [];
  }

  getAllVulnerabilities(): Vulnerability[] {
    return Array.from(this.vulnerabilities.values());
  }

  getAllVendors(): Vendor[] {
    return Array.from(this.vendors.values());
  }

  searchVendorsByName(query: string): Vendor[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllVendors().filter((vendor) =>
      vendor.name.toLowerCase().includes(lowerQuery),
    );
  }

  searchVulnerabilitiesByTitle(query: string): Vulnerability[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllVulnerabilities().filter((vuln) =>
      vuln.title.toLowerCase().includes(lowerQuery),
    );
  }

  getVulnerabilityByCveId(id: string): Vulnerability | undefined {
    return this.vulnerabilitiesByCveId.get(id);
  }

  getUnpatchedVulnerabilities(): Vulnerability[] {
    return this.getAllVulnerabilities().filter(
      (vuln) => vuln.status.toLowerCase() !== "patched",
    );
  }

  getVulnerabilitiesByDateRange(
    startDate?: string,
    endDate?: string,
  ): Vulnerability[] {
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    return this.getAllVulnerabilities().filter((vuln) => {
      const vulnDate = new Date(vuln.published);
      return (!start || vulnDate >= start) && (!end || vulnDate <= end);
    });
  }
}
