export type FieldKind = "text" | "textarea" | "number" | "checkbox" | "select";

export type FieldValue = string | number | boolean;

export type HttpMethod = "GET" | "POST";

export interface SelectOption {
  label: string;
  value: string;
  description?: string;
}

export interface VisibilityRule {
  field: string;
  equals?: FieldValue;
  notEquals?: FieldValue;
  truthy?: boolean;
}

export interface RemoteOptionsSource {
  type: "remote-options";
  url: string;
  method?: HttpMethod;
  queryParam?: string;
  labelPath: string;
  valuePath: string;
  descriptionPath?: string;
  resultsPath?: string;
  dependsOn?: string[];
}

export interface RemoteFieldValidator {
  type: "remote-field";
  url: string;
  method?: HttpMethod;
  debounceMs?: number;
}

export interface RemoteObjectValidator {
  type: "remote-object";
  url: string;
  method?: HttpMethod;
}

export type FieldValidatorSpec = RemoteFieldValidator;

export type ObjectValidatorSpec = RemoteObjectValidator;

export interface FieldSchema {
  name: string;
  label: string;
  kind: FieldKind;
  description?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: FieldValue;
  options?: SelectOption[];
  rows?: number;
  dataSource?: RemoteOptionsSource;
  validators?: FieldValidatorSpec[];
  visibleWhen?: VisibilityRule;
}

export interface AuthoringSchema {
  type: string;
  title: string;
  summary: string;
  className: string;
  authoringMode: "guided" | "guided-with-markdown-escape-hatch";
  validators?: ObjectValidatorSpec[];
  fields: FieldSchema[];
}

export type AuthoringDraft = Record<string, FieldValue | "">;

export interface SavedDocument {
  definitionType: string;
  savedAt: string;
  values: Record<string, FieldValue>;
}

export interface ValidationIssue {
  message: string;
  path?: string;
  validatorUrl?: string;
}
