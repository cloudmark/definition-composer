# Authoring Kit

`Authoring Kit` is a small TypeScript-first repository for building guided editors from decorated classes.

Instead of making authors hand-write JSON or Markdown, you define a class with decorators, reflect it into a normalized schema, and render that schema in a UI. The same model can power skills, prompt templates, workflows, rules, or any other authored definition.

## Why this exists

The interesting part here is not “forms” in the generic sense. The interesting part is:

- Authoring models as regular TypeScript classes.
- Using decorators to attach field metadata, remote data sources, and validation behavior.
- Reflecting those classes into a transportable schema.
- Rendering that schema in React without tying the concept to one domain such as “skills”.

## Repository layout

```text
.
├── packages
│   ├── authoring-core
│   │   └── src
│   └── authoring-react
│       └── src
└── apps
    └── demo
        └── src
```

- `packages/authoring-core`
  Decorators, schema types, reflection, runtime contracts, and a fetch-capable runtime adapter.
- `packages/authoring-react`
  React renderer for an `AuthoringSchema`, including remote option loading and async validation hooks.
- `apps/demo`
  Vite app showing how to consume the packages with mocked remote endpoints and object-level validation.

## Core concepts

### 1. Decorated definitions

You define a class once and decorate it:

```ts
import { Definition, Field } from "@definition-composer/core";

@Definition({
  type: "workflow",
  title: "Workflow Definition",
  summary: "A reusable workflow editor.",
  validators: [
    {
      type: "remote-object",
      url: "/api/validate/workflow",
      method: "POST",
    },
  ],
})
class WorkflowDefinition {
  @Field({
    label: "Team",
    kind: "select",
    dataSource: {
      type: "remote-options",
      url: "/api/teams/options",
      labelPath: "name",
      valuePath: "id",
    },
  })
  teamId!: string;

  @Field({
    label: "Repository",
    validators: [
      {
        type: "remote-field",
        url: "/api/validate/repository",
        method: "POST",
      },
    ],
  })
  repository!: string;
}
```

### 2. Reflection to normalized schema

The class becomes an `AuthoringSchema`:

```ts
import { AuthoringReflectionService } from "@definition-composer/core";

const schema = AuthoringReflectionService.buildSchema(WorkflowDefinition);
```

That schema is plain data and can be inspected, persisted, transmitted, or rendered by a UI.

### 3. Runtime hooks for remote behavior

Remote options and validation are declared in metadata, but executed by a runtime adapter.

This keeps the decorators declarative and lets you swap implementations:

- browser `fetch`
- server-side fetchers
- React Query / TanStack Query wrappers
- mocked in-memory adapters for demos and tests

### 4. React composition

The React package exposes `DefinitionComposer`, a generic component that renders a reflected schema and delegates remote behavior to an `AuthoringRuntime`:

```tsx
import { AuthoringRuntime } from "@definition-composer/core";
import { DefinitionComposer } from "@definition-composer/react";

const runtime = new AuthoringRuntime({
  async resolveOptions(source, context) {
    return [];
  },
});

<DefinitionComposer
  schema={schema}
  runtime={runtime}
  onSave={(document) => {
    console.log(document);
  }}
/>;
```

## Remote options

Fields can declare a remote option source:

```ts
dataSource: {
  type: "remote-options",
  url: "/api/projects/options",
  method: "POST",
  labelPath: "name",
  valuePath: "id",
  dependsOn: ["teamId"],
}
```

The runtime receives:

- the field schema
- the current draft
- the optional search query

and returns normalized `{ label, value }` options.

## Field-level validation

Fields can declare remote validators:

```ts
validators: [
  {
    type: "remote-field",
    url: "/api/validate/repository",
    method: "POST",
  },
]
```

The runtime can validate:

- a single value
- the field plus the full draft
- multiple validators in sequence

## Object-level validation

Definitions can also declare validators at the root level:

```ts
validators: [
  {
    type: "remote-object",
    url: "/api/validate/workflow",
    method: "POST",
  },
]
```

This is intended for rules that need the full object, for example:

- cross-field consistency
- production approval rules
- conditional required fields
- server-side business policy checks

Object validators can return:

- form-level errors
- field-targeted errors by `path`

## Visibility rules

Fields can declare simple visibility conditions:

```ts
visibleWhen: {
  field: "allowAdvancedMarkdown",
  equals: true,
}
```

This keeps common conditional UI logic inside metadata without introducing a full rules engine.

## Development

Install dependencies:

```bash
npm install
```

Start the demo app:

```bash
npm run dev
```

Build the whole workspace:

```bash
npm run build
```

Run the test suite:

```bash
npm test
```

## Current status

This repo is intentionally small. It is currently aimed at proving out:

- decorator-driven schema extraction
- generic remote option contracts
- field-level async validation
- object-level async validation
- a React renderer that consumes the reflected schema

The next likely step, if this graduates beyond a POC, is to stabilize the schema and runtime contracts before adding more widgets or framework integrations.
