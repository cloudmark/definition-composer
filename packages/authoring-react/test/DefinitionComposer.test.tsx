import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthoringRuntime, type AuthoringSchema } from "@definition-composer/core";
import { DefinitionComposer } from "@definition-composer/react";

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
      name: "name",
      label: "Name",
      kind: "text",
      required: true,
    },
    {
      name: "allowAdvanced",
      label: "Allow advanced",
      kind: "checkbox",
      defaultValue: false,
    },
    {
      name: "advancedNotes",
      label: "Advanced notes",
      kind: "textarea",
      visibleWhen: {
        field: "allowAdvanced",
        equals: true,
      },
    },
    {
      name: "teamId",
      label: "Team",
      kind: "select",
      dataSource: {
        type: "remote-options",
        url: "/api/teams",
        labelPath: "name",
        valuePath: "id",
      },
    },
  ],
};

describe("DefinitionComposer", () => {
  it("renders remote select options and visibleWhen fields", async () => {
    const runtime = new AuthoringRuntime({
      resolveOptions: vi.fn().mockResolvedValue([
        {
          label: "Platform",
          value: "platform",
        },
      ]),
    });

    render(<DefinitionComposer schema={schema} runtime={runtime} />);

    expect(screen.queryByLabelText("Advanced notes")).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Platform" })).toBeInTheDocument();
    });

    await userEvent.click(screen.getByLabelText("Allow advanced"));
    expect(screen.getByLabelText("Advanced notes")).toBeInTheDocument();
  });

  it("submits a normalized payload when validation succeeds", async () => {
    const onSave = vi.fn();
    const runtime = new AuthoringRuntime({
      resolveOptions: vi.fn().mockResolvedValue([
        {
          label: "Platform",
          value: "platform",
        },
      ]),
      validateField: vi.fn().mockResolvedValue([]),
      validateDocument: vi.fn().mockResolvedValue([]),
    });

    render(<DefinitionComposer schema={schema} runtime={runtime} onSave={onSave} />);

    await userEvent.type(screen.getByLabelText("Name"), "Release Promotion");
    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Platform" })).toBeInTheDocument();
    });
    await userEvent.selectOptions(screen.getByLabelText("Team"), "platform");
    await userEvent.click(screen.getByRole("button", { name: "Save definition payload" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    expect(onSave.mock.calls[0][0]).toMatchObject({
      definitionType: "workflow",
      values: {
        name: "Release Promotion",
        allowAdvanced: false,
        advancedNotes: "",
        teamId: "platform",
      },
    });
  });

  it("surfaces field and object validation errors and blocks save", async () => {
    const onSave = vi.fn();
    const runtime = new AuthoringRuntime({
      resolveOptions: vi.fn().mockResolvedValue([]),
      validateField: vi.fn().mockImplementation(async (_validator, context) => {
        if (context.field.name === "name") {
          return [{ message: "Name is required" }];
        }

        return [];
      }),
      validateDocument: vi.fn().mockResolvedValue([
        {
          message: "Workflow is not ready to save",
        },
      ]),
    });

    render(<DefinitionComposer schema={schema} runtime={runtime} onSave={onSave} />);

    await userEvent.click(screen.getByRole("button", { name: "Save definition payload" }));

    await waitFor(() => {
      expect(screen.getByText("Name is required.")).toBeInTheDocument();
      expect(screen.getByText("Workflow is not ready to save")).toBeInTheDocument();
    });

    expect(onSave).not.toHaveBeenCalled();
  });
});
