import fs from "fs";
import type { Schema, ParsedRecord } from "../models/types.js";

export interface FileParseResult {
  schema: Schema;
  dataLines: string[];
}

export async function parseFile(filePath: string): Promise<FileParseResult> {
  const content = await fs.promises.readFile(filePath, "utf-8");

  let formatLine = "";
  let versionLine = "";
  const dataLines: string[] = [];

  content.split("\n").forEach((line: string) => {
    if (line.startsWith("#")) {
      if (line.startsWith("# FORMAT:")) {
        formatLine = line;
      } else if (line.startsWith("# VERSION:")) {
        versionLine = line;
      }
    } else if (line.trim() !== "") {
      dataLines.push(line);
    }
  });

  const columns = formatLine
    .replace("# FORMAT:", "")
    .trim()
    .split("|")
    .map((s) => s.trim());

  const firstDataLine = dataLines[0];
  const recordType = firstDataLine ? (firstDataLine.split("|")[0] ?? "") : "";

  const schema: Schema = {
    version: versionLine.replace("# VERSION:", "").trim(),
    columns,
    recordType,
  };

  return { schema, dataLines };
}

export function parseLine(line: string, schema: Schema): ParsedRecord {
  const values = line.split("|");
  const record: ParsedRecord = {};

  if (values.length !== schema.columns.length)
    console.warn(
      `Data line has ${values.length} values but expected ${schema.columns.length} based on schema`,
    );

  schema.columns.forEach((column, i) => {
    record[column] = values[i] ?? "";
  });

  return record;
}
