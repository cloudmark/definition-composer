import { describe, expect, it, vi } from "vitest";
import { AuthoringRuntime, createFetchRuntime, type AuthoringSchema } from "@definition-composer/core";

const schema: AuthoringSchema = {
  type: "workflow",
  title: "Workflow",
  summary: "Workflow definition",
  className: "WorkflowDefinition",
  authoringMode: "guided",
  validators: [
    {
      type: "remote-object",
      url: "/api/validate/workflow",
      method: "POST",
    },
  ],
  fields: [
    {
      name: "teamId",
      label: "Team",
      kind: "select",
      dataSource: {
        type: "remote-options",
        url: "/api/teams",
        method: "GET",
        queryParam: "search",
        labelPath: "name",
        valuePath: "id",
      },
    },
    {
      name: "repository",
      label: "Repository",
      kind: "text",
      validators: [
        {
          type: "remote-field",
          url: "/api/validate/repository",
          method: "POST",
        },
      ],
    },
  ],
};

describe("AuthoringRuntime", () => {
  it("delegates option resolution and validation to the adapter", async () => {
    const runtime = new AuthoringRuntime({
      resolveOptions: vi.fn().mockResolvedValue([{ label: "Platform", value: "platform" }]),
      validateField: vi.fn().mockResolvedValue([{ message: "Invalid repository" }]),
      validateDocument: vi.fn().mockResolvedValue([{ message: "Workflow invalid", path: "teamId" }]),
    });

    const draft = {
      teamId: "",
      repository: "bad-value",
    };

    const options = await runtime.loadFieldOptions(schema, schema.fields[0], draft, "plat");
    const fieldIssues = await runtime.validateField(schema, schema.fields[1], draft);
    const objectIssues = await runtime.validateDocument(schema, draft);

    expect(options).toEqual([{ label: "Platform", value: "platform" }]);
    expect(fieldIssues).toEqual([{ message: "Invalid repository" }]);
    expect(objectIssues).toEqual([{ message: "Workflow invalid", path: "teamId" }]);
  });
});

describe("createFetchRuntime", () => {
  it("builds GET option requests with query and dependencies", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      json: async () => [{ id: "platform", name: "Platform" }],
    });
    const runtime = createFetchRuntime(fetcher as typeof fetch);

    const options = await runtime.resolveOptions!(
      {
        type: "remote-options",
        url: "/api/teams",
        method: "GET",
        queryParam: "q",
        labelPath: "name",
        valuePath: "id",
        dependsOn: ["teamId"],
      },
      {
        schema,
        field: schema.fields[0],
        draft: {
          teamId: "platform",
          repository: "",
        },
        query: "pla",
      },
    );

    expect(fetcher).toHaveBeenCalledWith("/api/teams?q=pla&teamId=platform");
    expect(options).toEqual([{ label: "Platform", value: "platform", description: undefined }]);
  });

  it("normalizes field and object validation responses", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        json: async () => ({
          issues: [{ message: "Repository is invalid" }],
        }),
      })
      .mockResolvedValueOnce({
        json: async () => ({
          valid: false,
          message: "Workflow cannot be saved",
        }),
      });

    const runtime = createFetchRuntime(fetcher as typeof fetch);

    const fieldIssues = await runtime.validateField!(
      {
        type: "remote-field",
        url: "/api/validate/repository",
        method: "POST",
      },
      {
        schema,
        field: schema.fields[1],
        draft: {
          teamId: "platform",
          repository: "platform/root",
        },
        value: "platform/root",
      },
    );

    const objectIssues = await runtime.validateDocument!(
      {
        type: "remote-object",
        url: "/api/validate/workflow",
        method: "POST",
      },
      {
        schema,
        draft: {
          teamId: "platform",
          repository: "platform/root",
        },
      },
    );

    expect(fieldIssues).toEqual([
      {
        message: "Repository is invalid",
        path: undefined,
        validatorUrl: "/api/validate/repository",
      },
    ]);
    expect(objectIssues).toEqual([
      {
        message: "Workflow cannot be saved",
        validatorUrl: "/api/validate/workflow",
      },
    ]);
  });
});
