import {
  AuthoringRuntime,
  type RuntimeAdapter,
  type SelectOption,
  type ValidationIssue,
} from "@definition-composer/core";

const teams = [
  { id: "platform", name: "Platform", region: "EU" },
  { id: "growth", name: "Growth", region: "US" },
  { id: "risk", name: "Risk", region: "UK" },
];

const projectsByTeam: Record<string, SelectOption[]> = {
  platform: [
    { label: "Control Plane", value: "control-plane" },
    { label: "Release Engine", value: "release-engine" },
  ],
  growth: [
    { label: "Lifecycle Emails", value: "lifecycle-emails" },
    { label: "Referral Program", value: "referral-program" },
  ],
  risk: [
    { label: "Fraud Review", value: "fraud-review" },
    { label: "Sanctions Watch", value: "sanctions-watch" },
  ],
};

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const adapter: RuntimeAdapter = {
  async resolveOptions(source, context) {
    await wait(220);

    if (source.url === "/api/teams/options") {
      return teams.map((team) => ({
        label: team.name,
        value: team.id,
        description: team.region,
      }));
    }

    if (source.url === "/api/projects/options") {
      const teamId = String(context.draft.teamId ?? "");
      return projectsByTeam[teamId] ?? [];
    }

    return [];
  },

  async validateField(validator, context) {
    await wait(240);

    if (validator.url !== "/api/validate/repository") {
      return [];
    }

    const value = String(context.value ?? "").trim();
    const issues: ValidationIssue[] = [];

    if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(value)) {
      issues.push({
        message: "Repository slug must look like team-name/service-name.",
        validatorUrl: validator.url,
      });
    }

    if (value === "platform/root") {
      issues.push({
        message: "platform/root is reserved and cannot be used.",
        validatorUrl: validator.url,
      });
    }

    return issues;
  },

  async validateDocument(validator, context) {
    await wait(260);

    if (validator.url !== "/api/validate/workflow") {
      return [];
    }

    const issues: ValidationIssue[] = [];

    if (context.draft.environment === "production" && context.draft.approvalRequired !== true) {
      issues.push({
        path: "approvalRequired",
        message: "Production workflows must require approval.",
        validatorUrl: validator.url,
      });
    }

    if (!context.draft.teamId || !context.draft.projectId) {
      issues.push({
        message: "Select both a team and a project before saving the workflow.",
        validatorUrl: validator.url,
      });
    }

    return issues;
  },
};

export const demoRuntime = new AuthoringRuntime(adapter);
