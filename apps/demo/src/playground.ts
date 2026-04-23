import { AuthoringReflectionService, Definition, Field, type AuthoringSchema, type DefinitionClass } from "@definition-composer/core";

export interface PlaygroundResult {
  diagnostics: string[];
  error: string | null;
  schema: AuthoringSchema | null;
}

function formatDiagnostic(diagnostic: import("typescript").Diagnostic, ts: typeof import("typescript")) {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");

  if (!diagnostic.file || diagnostic.start === undefined) {
    return message;
  }

  const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
  return `Line ${line + 1}, column ${character + 1}: ${message}`;
}

function pickDecoratedClass(moduleExports: Record<string, unknown>) {
  const candidates = Object.values(moduleExports).filter(
    (candidate): candidate is DefinitionClass => typeof candidate === "function",
  );

  for (const candidate of candidates) {
    try {
      AuthoringReflectionService.buildSchema(candidate);
      return candidate;
    } catch {
      continue;
    }
  }

  return null;
}

export async function reflectDefinitionSource(source: string): Promise<PlaygroundResult> {
  const ts = await import("typescript");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      experimentalDecorators: true,
      useDefineForClassFields: false,
    },
    fileName: "playground-definition.ts",
    reportDiagnostics: true,
  });

  const diagnostics = transpiled.diagnostics?.map((diagnostic) => formatDiagnostic(diagnostic, ts)) ?? [];

  if (diagnostics.length > 0) {
    return {
      diagnostics,
      error: "TypeScript compilation failed.",
      schema: null,
    };
  }

  try {
    const module = {
      exports: {} as Record<string, unknown>,
    };

    const evaluator = new Function(
      "module",
      "exports",
      "Definition",
      "Field",
      "window",
      "document",
      "fetch",
      "globalThis",
      `"use strict";\n${transpiled.outputText}\nreturn module.exports;`,
    );

    const evaluatedExports = evaluator(
      module,
      module.exports,
      Definition,
      Field,
      undefined,
      undefined,
      undefined,
      undefined,
    ) as Record<string, unknown>;

    const definitionClass = pickDecoratedClass(evaluatedExports);

    if (!definitionClass) {
      return {
        diagnostics: [],
        error: "Export at least one decorated class with `export class YourDefinition { ... }`.",
        schema: null,
      };
    }

    return {
      diagnostics: [],
      error: null,
      schema: AuthoringReflectionService.buildSchema(definitionClass),
    };
  } catch (error) {
    return {
      diagnostics: [],
      error: error instanceof Error ? error.message : String(error),
      schema: null,
    };
  }
}
