import { useEffect, useState } from "react";
import {
  AuthoringRuntime,
  type AuthoringDraft,
  type AuthoringSchema,
  type FieldSchema,
  type FieldValue,
  type SavedDocument,
  type SelectOption,
  type ValidationIssue,
} from "@definition-composer/core";

export interface DefinitionComposerProps {
  schema: AuthoringSchema;
  runtime?: AuthoringRuntime;
  initialValue?: Partial<AuthoringDraft>;
  saveLabel?: string;
  onChange?: (draft: AuthoringDraft) => void;
  onSave?: (document: SavedDocument) => void | Promise<void>;
}

function buildInitialDraft(schema: AuthoringSchema, initialValue?: Partial<AuthoringDraft>) {
  return schema.fields.reduce<AuthoringDraft>((draft, field) => {
    if (field.kind === "checkbox") {
      draft[field.name] = initialValue?.[field.name] ?? Boolean(field.defaultValue);
      return draft;
    }

    draft[field.name] = initialValue?.[field.name] ?? field.defaultValue ?? "";
    return draft;
  }, {});
}

function coerceSavedValue(field: FieldSchema, value: FieldValue | ""): FieldValue {
  if (field.kind === "checkbox") {
    return Boolean(value);
  }

  if (field.kind === "number") {
    return value === "" ? 0 : Number(value);
  }

  return String(value);
}

function collectLocalFieldIssues(field: FieldSchema, value: FieldValue | "") {
  if (!field.required) {
    return [];
  }

  const isMissing =
    field.kind === "checkbox"
      ? value !== true
      : value === "" || value === undefined || (typeof value === "string" && value.trim() === "");

  if (!isMissing) {
    return [];
  }

  return [`${field.label} is required.`];
}

function isFieldVisible(field: FieldSchema, draft: AuthoringDraft) {
  if (!field.visibleWhen) {
    return true;
  }

  const controllingValue = draft[field.visibleWhen.field];

  if (field.visibleWhen.truthy !== undefined) {
    return Boolean(controllingValue) === field.visibleWhen.truthy;
  }

  if (field.visibleWhen.equals !== undefined) {
    return controllingValue === field.visibleWhen.equals;
  }

  if (field.visibleWhen.notEquals !== undefined) {
    return controllingValue !== field.visibleWhen.notEquals;
  }

  return true;
}

function renderIssues(issues: string[]) {
  if (!issues.length) {
    return null;
  }

  return (
    <ul className="definition-composer__issues">
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  );
}

export function DefinitionComposer({
  schema,
  runtime = new AuthoringRuntime(),
  initialValue,
  saveLabel = "Save definition payload",
  onChange,
  onSave,
}: DefinitionComposerProps) {
  const [draft, setDraft] = useState<AuthoringDraft>(() => buildInitialDraft(schema, initialValue));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [remoteOptions, setRemoteOptions] = useState<Record<string, SelectOption[]>>({});
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDraft(buildInitialDraft(schema, initialValue));
    setFieldErrors({});
    setFormErrors([]);
  }, [schema, initialValue]);

  useEffect(() => {
    const activeFields = schema.fields.filter(
      (field) => field.kind === "select" && field.dataSource && isFieldVisible(field, draft),
    );

    if (!activeFields.length) {
      return;
    }

    let cancelled = false;

    async function hydrateFieldOptions(field: FieldSchema) {
      setLoadingOptions((current) => ({
        ...current,
        [field.name]: true,
      }));

      const options = await runtime.loadFieldOptions(schema, field, draft);

      if (cancelled) {
        return;
      }

      setRemoteOptions((current) => ({
        ...current,
        [field.name]: options,
      }));
      setLoadingOptions((current) => ({
        ...current,
        [field.name]: false,
      }));
    }

    activeFields.forEach((field) => {
      void hydrateFieldOptions(field);
    });

    return () => {
      cancelled = true;
    };
  }, [runtime, schema, draft]);

  const visibleFields = schema.fields.filter((field) => isFieldVisible(field, draft));

  function updateField(name: string, nextValue: FieldValue | "") {
    setDraft((current) => {
      const nextDraft = {
        ...current,
        [name]: nextValue,
      };
      onChange?.(nextDraft);
      return nextDraft;
    });
  }

  async function validateField(field: FieldSchema, nextDraft: AuthoringDraft) {
    const localIssues = collectLocalFieldIssues(field, nextDraft[field.name]);
    const remoteIssues = localIssues.length ? [] : await runtime.validateField(schema, field, nextDraft);
    const issues = [...localIssues, ...remoteIssues.map((issue) => issue.message)];

    setFieldErrors((current) => ({
      ...current,
      [field.name]: issues,
    }));

    return issues;
  }

  function recordObjectIssues(issues: ValidationIssue[]) {
    const nextFieldErrors: Record<string, string[]> = {};
    const nextFormErrors: string[] = [];

    issues.forEach((issue) => {
      if (issue.path) {
        nextFieldErrors[issue.path] = [...(nextFieldErrors[issue.path] ?? []), issue.message];
        return;
      }

      nextFormErrors.push(issue.message);
    });

    setFieldErrors((current) => {
      const merged = { ...current };

      Object.entries(nextFieldErrors).forEach(([path, messages]) => {
        merged[path] = [...(merged[path] ?? []), ...messages];
      });

      return merged;
    });
    setFormErrors(nextFormErrors);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextFieldErrors: Record<string, string[]> = {};

    for (const field of visibleFields) {
      const issues = await validateField(field, draft);
      if (issues.length) {
        nextFieldErrors[field.name] = issues;
      }
    }

    setFieldErrors(nextFieldErrors);

    const objectIssues = await runtime.validateDocument(schema, draft);
    recordObjectIssues(objectIssues);

    const hasFieldErrors = Object.values(nextFieldErrors).some((messages) => messages.length > 0);
    if (hasFieldErrors || objectIssues.length > 0) {
      return;
    }

    const values = schema.fields.reduce<Record<string, FieldValue>>((accumulator, field) => {
      accumulator[field.name] = coerceSavedValue(field, draft[field.name]);
      return accumulator;
    }, {});

    await onSave?.({
      definitionType: schema.type,
      savedAt: new Date().toISOString(),
      values,
    });
  }

  return (
    <form className="definition-composer" noValidate onSubmit={handleSubmit}>
      {formErrors.length ? (
        <div className="definition-composer__form-alert">
          <strong>Object validation failed</strong>
          {renderIssues(formErrors)}
        </div>
      ) : null}

      {visibleFields.map((field) => {
        const options = field.dataSource ? remoteOptions[field.name] ?? [] : field.options ?? [];
        const issues = fieldErrors[field.name] ?? [];

        return (
          <div key={field.name} className="definition-composer__field">
            <div className="definition-composer__field-header">
              <label htmlFor={field.name}>{field.label}</label>
              <code>{field.kind}</code>
            </div>

            {field.description ? (
              <p className="definition-composer__field-description">{field.description}</p>
            ) : null}

            {field.kind === "textarea" ? (
              <textarea
                id={field.name}
                name={field.name}
                rows={field.rows ?? 4}
                placeholder={field.placeholder}
                required={field.required}
                value={String(draft[field.name])}
                onBlur={() => {
                  void validateField(field, draft);
                }}
                onChange={(event) => updateField(field.name, event.target.value)}
              />
            ) : null}

            {field.kind === "checkbox" ? (
              <label className="definition-composer__checkbox" htmlFor={field.name}>
                <input
                  id={field.name}
                  name={field.name}
                  type="checkbox"
                  checked={Boolean(draft[field.name])}
                  onChange={(event) => updateField(field.name, event.target.checked)}
                />
                <span>Enabled</span>
              </label>
            ) : null}

            {field.kind === "select" ? (
              <select
                id={field.name}
                name={field.name}
                required={field.required}
                value={String(draft[field.name])}
                onBlur={() => {
                  void validateField(field, draft);
                }}
                onChange={(event) => updateField(field.name, event.target.value)}
              >
                <option value="">{loadingOptions[field.name] ? "Loading..." : "Select an option"}</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : null}

            {(field.kind === "text" || field.kind === "number") ? (
              <input
                id={field.name}
                name={field.name}
                type={field.kind === "number" ? "number" : "text"}
                placeholder={field.placeholder}
                required={field.required}
                value={String(draft[field.name])}
                onBlur={() => {
                  void validateField(field, draft);
                }}
                onChange={(event) => updateField(field.name, event.target.value)}
              />
            ) : null}

            {renderIssues(issues)}
          </div>
        );
      })}

      <button className="definition-composer__submit" type="submit">
        {saveLabel}
      </button>
    </form>
  );
}

export const AuthoringEditor = DefinitionComposer;
export type AuthoringEditorProps = DefinitionComposerProps;
