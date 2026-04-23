import type {
  AuthoringSchema,
  FieldKind,
  FieldSchema,
  FieldValidatorSpec,
  FieldValue,
  ObjectValidatorSpec,
  RemoteOptionsSource,
  VisibilityRule,
} from "./schema";

const AUTHORING_DEFINITION = Symbol("authoring-definition");
const AUTHORING_FIELDS = Symbol("authoring-fields");

interface DefinitionOptions {
  type: string;
  title: string;
  summary: string;
  authoringMode?: AuthoringSchema["authoringMode"];
  validators?: ObjectValidatorSpec[];
}

interface FieldOptions {
  label: string;
  kind?: FieldKind;
  description?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: FieldValue;
  options?: FieldSchema["options"];
  rows?: number;
  order?: number;
  dataSource?: RemoteOptionsSource;
  validators?: FieldValidatorSpec[];
  visibleWhen?: VisibilityRule;
}

type StoredField = Omit<FieldOptions, "kind"> & {
  name: string;
  kind: FieldKind;
};

export interface DefinitionClass<T = object> {
  new (): T;
  [AUTHORING_DEFINITION]?: DefinitionOptions;
  [AUTHORING_FIELDS]?: StoredField[];
}

function getOrCreateFieldBucket(target: DefinitionClass) {
  if (!Object.prototype.hasOwnProperty.call(target, AUTHORING_FIELDS)) {
    Object.defineProperty(target, AUTHORING_FIELDS, {
      value: [],
      enumerable: false,
      writable: true,
      configurable: false,
    });
  }

  return target[AUTHORING_FIELDS] as StoredField[];
}

export function Definition(options: DefinitionOptions) {
  return function <T extends DefinitionClass>(target: T) {
    Object.defineProperty(target, AUTHORING_DEFINITION, {
      value: {
        ...options,
        authoringMode: options.authoringMode ?? "guided",
      },
      enumerable: false,
      writable: false,
      configurable: false,
    });
  };
}

export function Field(options: FieldOptions) {
  return function (target: object, propertyKey: string | symbol) {
    const fields = getOrCreateFieldBucket(target.constructor as DefinitionClass);

    fields.push({
      name: String(propertyKey),
      kind: options.kind ?? "text",
      ...options,
    });
  };
}

export function readDefinition(target: DefinitionClass) {
  return target[AUTHORING_DEFINITION];
}

export function readFields(target: DefinitionClass): FieldSchema[] {
  const rawFields = [...(target[AUTHORING_FIELDS] ?? [])];

  return rawFields
    .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
    .map(({ order: _order, ...field }) => field);
}
