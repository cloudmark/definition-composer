import { describe, expect, it } from "vitest";
import { AuthoringReflectionService, Definition, Field } from "@definition-composer/core";

describe("AuthoringReflectionService", () => {
  it("builds a normalized schema from decorated classes", () => {
    @Definition({
      type: "policy",
      title: "Policy",
      summary: "Policy definition",
      validators: [
        {
          type: "remote-object",
          url: "/api/validate/policy",
          method: "POST",
        },
      ],
    })
    class PolicyDefinition {
      @Field({
        label: "Name",
        order: 2,
      })
      name!: string;

      @Field({
        label: "Region",
        kind: "select",
        order: 1,
        dataSource: {
          type: "remote-options",
          url: "/api/regions",
          labelPath: "name",
          valuePath: "id",
        },
      })
      regionId!: string;

      @Field({
        label: "Advanced notes",
        kind: "textarea",
        visibleWhen: {
          field: "isAdvanced",
          equals: true,
        },
        validators: [
          {
            type: "remote-field",
            url: "/api/validate/notes",
            method: "POST",
          },
        ],
        order: 3,
      })
      notes!: string;
    }

    const schema = AuthoringReflectionService.buildSchema(PolicyDefinition);

    expect(schema.type).toBe("policy");
    expect(schema.className).toBe("PolicyDefinition");
    expect(schema.validators).toEqual([
      {
        type: "remote-object",
        url: "/api/validate/policy",
        method: "POST",
      },
    ]);
    expect(schema.fields.map((field) => field.name)).toEqual(["regionId", "name", "notes"]);
    expect(schema.fields[0].dataSource?.url).toBe("/api/regions");
    expect(schema.fields[2].visibleWhen).toEqual({
      field: "isAdvanced",
      equals: true,
    });
    expect(schema.fields[2].validators?.[0].url).toBe("/api/validate/notes");
  });

  it("throws when a class has no definition metadata", () => {
    class PlainClass {}

    expect(() => AuthoringReflectionService.buildSchema(PlainClass)).toThrow(
      "Missing @Definition metadata",
    );
  });
});
