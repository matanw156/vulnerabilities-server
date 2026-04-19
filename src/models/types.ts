export interface Schema {
  version: string;
  columns: string[];
  recordType: string;
}

export interface ParsedRecord {
  [key: string]: string;
}

export interface Vendor extends ParsedRecord {
  type: "VENDOR";
  id: string;
  name: string;
  category: string;
  hq: string;
  founded: string;
}

export interface Vulnerability extends ParsedRecord {
  type: "VULN";
  id: string;
  cve_id: string;
  title: string;
  vendor_id: string;
  severity: string;
  cvss_score: string;
  affected_versions: string;
  status: string;
  published: string;
}
