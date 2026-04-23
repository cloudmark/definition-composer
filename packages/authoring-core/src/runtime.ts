import type {
  AuthoringDraft,
  AuthoringSchema,
  FieldSchema,
  FieldValidatorSpec,
  ObjectValidatorSpec,
  RemoteOptionsSource,
  SelectOption,
  ValidationIssue,
} from "./schema";

export interface ResolveOptionsContext {
  schema: AuthoringSchema;
  field: FieldSchema;
  draft: AuthoringDraft;
  query?: string;
}

export interface ValidateFieldContext {
  schema: AuthoringSchema;
  field: FieldSchema;
  draft: AuthoringDraft;
  value: AuthoringDraft[string];
}

export interface ValidateDocumentContext {
  schema: AuthoringSchema;
  draft: AuthoringDraft;
}

export interface RuntimeAdapter {
  resolveOptions?: (
    source: RemoteOptionsSource,
    context: ResolveOptionsContext,
  ) => Promise<SelectOption[]>;
  validateField?: (
    validator: FieldValidatorSpec,
    context: ValidateFieldContext,
  ) => Promise<ValidationIssue[]>;
  validateDocument?: (
    validator: ObjectValidatorSpec,
    context: ValidateDocumentContext,
  ) => Promise<ValidationIssue[]>;
}

function getByPath(input: unknown, path: string | undefined) {
  if (!path) {
    return undefined;
  }

  return path.split(".").reduce<unknown>((current, segment) => {
    if (current && typeof current === "object" && segment in (current as Record<string, unknown>)) {
      return (current as Record<string, unknown>)[segment];
    }

    return undefined;
  }, input);
}

function normalizeIssues(payload: unknown, fallbackUrl: string): ValidationIssue[] {
  if (Array.isArray(payload)) {
    return payload
      .filter((issue): issue is ValidationIssue => Boolean(issue) && typeof issue === "object")
      .map((issue) => ({
        message: issue.message,
        path: issue.path,
        validatorUrl: issue.validatorUrl ?? fallbackUrl,
      }));
  }

  if (
    payload &&
    typeof payload === "object" &&
    "valid" in payload &&
    (payload as { valid?: boolean }).valid === false
  ) {
    return [
      {
        message:
          (payload as { message?: string }).message ?? "The remote validator rejected this payload.",
        validatorUrl: fallbackUrl,
      },
    ];
  }

  if (
    payload &&
    typeof payload === "object" &&
    "issues" in payload &&
    Array.isArray((payload as { issues?: unknown[] }).issues)
  ) {
    return normalizeIssues((payload as { issues: unknown[] }).issues, fallbackUrl);
  }

  return [];
}

export class AuthoringRuntime {
  constructor(private readonly adapter: RuntimeAdapter = {}) {}

  async loadFieldOptions(
    schema: AuthoringSchema,
    field: FieldSchema,
    draft: AuthoringDraft,
    query?: string,
  ) {
    if (!field.dataSource || !this.adapter.resolveOptions) {
      return field.options ?? [];
    }

    return this.adapter.resolveOptions(field.dataSource, {
      schema,
      field,
      draft,
      query,
    });
  }

  async validateField(
    schema: AuthoringSchema,
    field: FieldSchema,
    draft: AuthoringDraft,
  ): Promise<ValidationIssue[]> {
    if (!field.validators?.length || !this.adapter.validateField) {
      return [];
    }

    const value = draft[field.name];
    const issues = await Promise.all(
      field.validators.map((validator) =>
        this.adapter.validateField!(validator, {
          schema,
          field,
          draft,
          value,
        }),
      ),
    );

    return issues.flat();
  }

  async validateDocument(schema: AuthoringSchema, draft: AuthoringDraft): Promise<ValidationIssue[]> {
    if (!schema.validators?.length || !this.adapter.validateDocument) {
      return [];
    }

    const issues = await Promise.all(
      schema.validators.map((validator) =>
        this.adapter.validateDocument!(validator, {
          schema,
          draft,
        }),
      ),
    );

    return issues.flat();
  }
}

export function createFetchRuntime(fetcher: typeof fetch = fetch): RuntimeAdapter {
  return {
    async resolveOptions(source, context) {
      const method = source.method ?? "GET";

      if (method === "GET") {
        const url = new URL(source.url, "http://localhost");
        const queryParam = source.queryParam ?? "q";

        if (context.query) {
          url.searchParams.set(queryParam, context.query);
        }

        source.dependsOn?.forEach((dependency) => {
          const value = context.draft[dependency];
          if (value !== undefined && value !== "") {
            url.searchParams.set(dependency, String(value));
          }
        });

        const response = await fetcher(url.pathname + url.search);
        const payload = await response.json();
        const rows = (getByPath(payload, source.resultsPath) as unknown[]) ?? (payload as unknown[]);

        return rows.map((row) => ({
          label: String(getByPath(row, source.labelPath) ?? ""),
          value: String(getByPath(row, source.valuePath) ?? ""),
          description: source.descriptionPath
            ? String(getByPath(row, source.descriptionPath) ?? "")
            : undefined,
        }));
      }

      const response = await fetcher(source.url, {
        method,
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          query: context.query,
          draft: context.draft,
          fieldName: context.field.name,
        }),
      });
      const payload = await response.json();
      const rows = (getByPath(payload, source.resultsPath) as unknown[]) ?? (payload as unknown[]);

      return rows.map((row) => ({
        label: String(getByPath(row, source.labelPath) ?? ""),
        value: String(getByPath(row, source.valuePath) ?? ""),
        description: source.descriptionPath
          ? String(getByPath(row, source.descriptionPath) ?? "")
          : undefined,
      }));
    },

    async validateField(validator, context) {
      const response = await fetcher(validator.url, {
        method: validator.method ?? "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          schemaType: context.schema.type,
          fieldName: context.field.name,
          value: context.value,
          draft: context.draft,
        }),
      });
      const payload = await response.json();
      return normalizeIssues(payload, validator.url);
    },

    async validateDocument(validator, context) {
      const response = await fetcher(validator.url, {
        method: validator.method ?? "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          schemaType: context.schema.type,
          draft: context.draft,
        }),
      });
      const payload = await response.json();
      return normalizeIssues(payload, validator.url);
    },
  };
}
