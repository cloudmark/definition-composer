import {
  AuthoringReflectionService,
  Definition,
  Field,
  type AuthoringSchema,
  type DefinitionClass,
} from "@definition-composer/core";

export const definitionSourceByType: Record<string, string> = {
  "markdown-template": `@Definition({
  type: "markdown-template",
  title: "Markdown Template",
  summary:
    "Guided authoring for structured text templates, with an escape hatch for advanced authors who want raw Markdown.",
})
export class MarkdownTemplateDefinition {
  @Field({
    label: "Name",
    description: "Display name for this definition.",
    placeholder: "Incident update template",
    required: true,
    order: 1,
  })
  name!: string;

  @Field({
    label: "Goal",
    kind: "textarea",
    description: "What this template is meant to help produce.",
    placeholder: "Turn rough operational notes into a crisp update for customers.",
    rows: 3,
    required: true,
    order: 2,
  })
  goal!: string;

  @Field({
    label: "Output style",
    kind: "select",
    description: "Controls how the resulting output should feel.",
    defaultValue: "structured",
    options: [
      { label: "Concise", value: "concise" },
      { label: "Structured", value: "structured" },
      { label: "Narrative", value: "narrative" },
    ],
    order: 3,
  })
  outputStyle!: string;

  @Field({
    label: "Allow advanced Markdown",
    kind: "checkbox",
    description: "Expose a raw Markdown editor for advanced users.",
    defaultValue: true,
    order: 4,
  })
  allowAdvancedMarkdown!: boolean;

  @Field({
    label: "Advanced Markdown",
    kind: "textarea",
    description: "Optional raw Markdown override.",
    placeholder: "# Template\\n\\n## Goal\\n...\\n",
    rows: 8,
    visibleWhen: {
      field: "allowAdvancedMarkdown",
      equals: true,
    },
    order: 5,
  })
  rawMarkdown!: string;
}`,
  workflow: `@Definition({
  type: "workflow",
  title: "Workflow Definition",
  summary:
    "A definition that demonstrates remote option loading, field-level validation, and whole-object validation.",
  validators: [
    {
      type: "remote-object",
      url: "/api/validate/workflow",
      method: "POST",
    },
  ],
})
export class WorkflowDefinition {
  @Field({
    label: "Workflow name",
    description: "Human-readable name for this workflow.",
    placeholder: "Release promotion",
    required: true,
    order: 1,
  })
  name!: string;

  @Field({
    label: "Team",
    kind: "select",
    description: "Loaded remotely from a simulated team directory.",
    required: true,
    dataSource: {
      type: "remote-options",
      url: "/api/teams/options",
      method: "GET",
      labelPath: "name",
      valuePath: "id",
      descriptionPath: "region",
    },
    order: 2,
  })
  teamId!: string;

  @Field({
    label: "Project",
    kind: "select",
    description: "Loaded remotely and filtered by the selected team.",
    required: true,
    dataSource: {
      type: "remote-options",
      url: "/api/projects/options",
      method: "POST",
      labelPath: "name",
      valuePath: "id",
      dependsOn: ["teamId"],
      resultsPath: "options",
    },
    order: 3,
  })
  projectId!: string;

  @Field({
    label: "Repository slug",
    description: "Validated remotely against a naming rule.",
    placeholder: "team-name/service-name",
    required: true,
    validators: [
      {
        type: "remote-field",
        url: "/api/validate/repository",
        method: "POST",
      },
    ],
    order: 4,
  })
  repository!: string;

  @Field({
    label: "Environment",
    kind: "select",
    required: true,
    defaultValue: "staging",
    options: [
      { label: "Sandbox", value: "sandbox" },
      { label: "Staging", value: "staging" },
      { label: "Production", value: "production" },
    ],
    order: 5,
  })
  environment!: string;

  @Field({
    label: "Approval required",
    kind: "checkbox",
    description: "Production workflows must enable this.",
    defaultValue: false,
    order: 6,
  })
  approvalRequired!: boolean;
}`,
};

@Definition({
  type: "markdown-template",
  title: "Markdown Template",
  summary:
    "Guided authoring for structured text templates, with an escape hatch for advanced authors who want raw Markdown.",
})
export class MarkdownTemplateDefinition {
  @Field({
    label: "Name",
    description: "Display name for this definition.",
    placeholder: "Incident update template",
    required: true,
    order: 1,
  })
  name!: string;

  @Field({
    label: "Goal",
    kind: "textarea",
    description: "What this template is meant to help produce.",
    placeholder: "Turn rough operational notes into a crisp update for customers.",
    rows: 3,
    required: true,
    order: 2,
  })
  goal!: string;

  @Field({
    label: "Output style",
    kind: "select",
    description: "Controls how the resulting output should feel.",
    defaultValue: "structured",
    options: [
      { label: "Concise", value: "concise" },
      { label: "Structured", value: "structured" },
      { label: "Narrative", value: "narrative" },
    ],
    order: 3,
  })
  outputStyle!: string;

  @Field({
    label: "Allow advanced Markdown",
    kind: "checkbox",
    description: "Expose a raw Markdown editor for advanced users.",
    defaultValue: true,
    order: 4,
  })
  allowAdvancedMarkdown!: boolean;

  @Field({
    label: "Advanced Markdown",
    kind: "textarea",
    description: "Optional raw Markdown override.",
    placeholder: "# Template\n\n## Goal\n...\n",
    rows: 8,
    visibleWhen: {
      field: "allowAdvancedMarkdown",
      equals: true,
    },
    order: 5,
  })
  rawMarkdown!: string;
}

@Definition({
  type: "workflow",
  title: "Workflow Definition",
  summary:
    "A definition that demonstrates remote option loading, field-level validation, and whole-object validation.",
  validators: [
    {
      type: "remote-object",
      url: "/api/validate/workflow",
      method: "POST",
    },
  ],
})
export class WorkflowDefinition {
  @Field({
    label: "Workflow name",
    description: "Human-readable name for this workflow.",
    placeholder: "Release promotion",
    required: true,
    order: 1,
  })
  name!: string;

  @Field({
    label: "Team",
    kind: "select",
    description: "Loaded remotely from a simulated team directory.",
    required: true,
    dataSource: {
      type: "remote-options",
      url: "/api/teams/options",
      method: "GET",
      labelPath: "name",
      valuePath: "id",
      descriptionPath: "region",
    },
    order: 2,
  })
  teamId!: string;

  @Field({
    label: "Project",
    kind: "select",
    description: "Loaded remotely and filtered by the selected team.",
    required: true,
    dataSource: {
      type: "remote-options",
      url: "/api/projects/options",
      method: "POST",
      labelPath: "name",
      valuePath: "id",
      dependsOn: ["teamId"],
      resultsPath: "options",
    },
    order: 3,
  })
  projectId!: string;

  @Field({
    label: "Repository slug",
    description: "Validated remotely against a naming rule.",
    placeholder: "team-name/service-name",
    required: true,
    validators: [
      {
        type: "remote-field",
        url: "/api/validate/repository",
        method: "POST",
      },
    ],
    order: 4,
  })
  repository!: string;

  @Field({
    label: "Environment",
    kind: "select",
    required: true,
    defaultValue: "staging",
    options: [
      { label: "Sandbox", value: "sandbox" },
      { label: "Staging", value: "staging" },
      { label: "Production", value: "production" },
    ],
    order: 5,
  })
  environment!: string;

  @Field({
    label: "Approval required",
    kind: "checkbox",
    description: "Production workflows must enable this.",
    defaultValue: false,
    order: 6,
  })
  approvalRequired!: boolean;
}

const registeredDefinitions: DefinitionClass[] = [MarkdownTemplateDefinition, WorkflowDefinition];

export function getAuthoringSchemas(): AuthoringSchema[] {
  return AuthoringReflectionService.buildSchemas(registeredDefinitions);
}
