import { readDefinition, readFields, type DefinitionClass } from "./decorators";
import type { AuthoringSchema } from "./schema";

export class AuthoringReflectionService {
  static buildSchema(definitionClass: DefinitionClass): AuthoringSchema {
    const definition = readDefinition(definitionClass);

    if (!definition) {
      throw new Error(
        `Missing @Definition metadata for ${definitionClass.name || "UnknownClass"}`,
      );
    }

    return {
      type: definition.type,
      title: definition.title,
      summary: definition.summary,
      className: definitionClass.name,
      authoringMode: definition.authoringMode ?? "guided",
      validators: definition.validators ?? [],
      fields: readFields(definitionClass),
    };
  }

  static buildSchemas(definitionClasses: DefinitionClass[]): AuthoringSchema[] {
    return definitionClasses.map((definitionClass) => this.buildSchema(definitionClass));
  }
}
