import { describe, expect, it } from "vitest";
import { definitionSourceByType } from "./demoDefinitions";
import { reflectDefinitionSource } from "./playground";

describe("reflectDefinitionSource", () => {
  it("builds a schema from an exported decorated class", async () => {
    const result = await reflectDefinitionSource(definitionSourceByType["markdown-template"]);

    expect(result.error).toBeNull();
    expect(result.schema?.type).toBe("markdown-template");
    expect(result.schema?.fields).toHaveLength(5);
  });

  it("returns a clear error for invalid TypeScript", async () => {
    const result = await reflectDefinitionSource(`export class BrokenDefinition {`);

    expect(result.schema).toBeNull();
    expect(result.error).toBe("TypeScript compilation failed.");
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it("requires an exported decorated class", async () => {
    const result = await reflectDefinitionSource(`class HiddenDefinition {}`);

    expect(result.schema).toBeNull();
    expect(result.error).toContain("Export at least one decorated class");
  });
});
