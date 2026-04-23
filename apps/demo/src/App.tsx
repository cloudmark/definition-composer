import { useDeferredValue, useEffect, useState } from "react";
import { DefinitionComposer } from "@definition-composer/react";
import type { SavedDocument } from "@definition-composer/core";
import { CodeSnippet } from "./CodeSnippet";
import { definitionSourceByType } from "./demoDefinitions";
import { demoRuntime } from "./demoRuntime";
import { reflectDefinitionSource } from "./playground";

const installSnippet = `npm install @definition-composer/core @definition-composer/react`;
const usageSnippet = `import { AuthoringReflectionService } from "@definition-composer/core";
import { DefinitionComposer } from "@definition-composer/react";

const schema = AuthoringReflectionService.buildSchema(WorkflowDefinition);

<DefinitionComposer
  schema={schema}
  runtime={runtime}
  onSave={(document) => {
    console.log(document);
  }}
/>;`;

const presetDefinitions = [
  {
    type: "markdown-template",
    label: "Markdown Template",
    summary: "Structured text authoring with an advanced markdown escape hatch.",
  },
  {
    type: "workflow",
    label: "Workflow Definition",
    summary: "Remote options, async field validation, and whole-object validation.",
  },
] as const;

export default function App() {
  const [selectedPreset, setSelectedPreset] = useState<(typeof presetDefinitions)[number]["type"]>(
    "workflow",
  );
  const [editorValue, setEditorValue] = useState(definitionSourceByType.workflow);
  const [savedDocument, setSavedDocument] = useState<SavedDocument | null>(null);
  const [playgroundResult, setPlaygroundResult] = useState<Awaited<ReturnType<typeof reflectDefinitionSource>>>({
    diagnostics: [],
    error: null,
    schema: null,
  });

  const deferredEditorValue = useDeferredValue(editorValue);

  useEffect(() => {
    setSavedDocument(null);
  }, [deferredEditorValue]);

  useEffect(() => {
    let cancelled = false;

    async function compileSource() {
      const nextResult = await reflectDefinitionSource(deferredEditorValue);

      if (!cancelled) {
        setPlaygroundResult(nextResult);
      }
    }

    void compileSource();

    return () => {
      cancelled = true;
    };
  }, [deferredEditorValue]);

  const generatedSchema = playgroundResult.schema;

  return (
    <div className="app-shell">
      <div className="grid-plane" />
      <div className="orb orb-left" />
      <div className="orb orb-right" />

      <header className="hero">
        <p className="eyebrow">Decorator-driven authoring</p>
        <h1>Write a definition once. See the generated schema immediately.</h1>
        <p className="hero-copy">
          This page is a small interactive explanation of the library. You edit a decorated
          TypeScript class, the metadata is reflected into a normalized schema, and that schema
          drives the generated React form below.
        </p>
        <div className="hero-grid">
          <div className="hero-steps">
            <div className="hero-step">
              <span>1</span>
              <div>
                <strong>Write the class</strong>
                <p>Use <code>@Definition</code> and <code>@Field</code> decorators.</p>
              </div>
            </div>
            <div className="hero-step">
              <span>2</span>
              <div>
                <strong>Generate the schema</strong>
                <p>The reflected JSON updates from the source you are editing.</p>
              </div>
            </div>
            <div className="hero-step">
              <span>3</span>
              <div>
                <strong>Render the UI</strong>
                <p>The same schema drives the form and saved payload.</p>
              </div>
            </div>
          </div>

          <aside className="hero-note">
            <span className="hero-note-label">Current state</span>
            <strong>{generatedSchema ? "Valid schema generated" : "Waiting for a valid exported class"}</strong>
            <p>
              Presets are included so the page stays useful as both a demo and a playground.
            </p>
          </aside>
        </div>
      </header>

      <main className="page-content">
        <section className="playground-grid">
          <section className="panel editor-panel">
            <div className="panel-kicker">Playground / Source</div>
            <div className="panel-header">
              <h2>Author A Definition</h2>
              <p>
                Use <code>@Definition</code> and <code>@Field</code>, then export the class. The
                schema below updates from the reflected metadata.
              </p>
            </div>

            <div className="preset-strip">
              {presetDefinitions.map((preset) => (
                <button
                  key={preset.type}
                  type="button"
                  className={selectedPreset === preset.type ? "preset-button active" : "preset-button"}
                  onClick={() => {
                    setSelectedPreset(preset.type);
                    setEditorValue(definitionSourceByType[preset.type]);
                  }}
                >
                  <strong>{preset.label}</strong>
                  <span>{preset.summary}</span>
                </button>
              ))}
            </div>

            <div className="editor-meta">
              <span className={generatedSchema ? "status-chip ready" : "status-chip"}>
                {generatedSchema ? "Schema generated" : "Needs a valid exported class"}
              </span>
              <span className="editor-hint">Globals available: `Definition`, `Field`</span>
            </div>

            <label className="editor-label" htmlFor="definition-source">
              Definition source
            </label>
            <textarea
              id="definition-source"
              className="source-editor"
              spellCheck={false}
              value={editorValue}
              onChange={(event) => setEditorValue(event.target.value)}
            />
          </section>

          <aside className="playground-sidebar">
            <section className="panel docs-panel">
              <div className="panel-kicker">Docs / Integration</div>
              <div className="panel-header">
                <h2>Use It In React</h2>
                <p>
                  The reflected schema can go straight into <code>DefinitionComposer</code>.
                </p>
              </div>

              <div className="docs-grid">
                <div className="doc-card">
                  <h3>Install</h3>
                  <CodeSnippet code={installSnippet} language="bash" compact />
                </div>

                <div className="doc-card">
                  <h3>Usage</h3>
                  <CodeSnippet code={usageSnippet} language="tsx" compact />
                </div>
              </div>
            </section>
          </aside>
        </section>

        <section className="panel schema-panel">
          <div className="panel-kicker">Reflection / Output</div>
          <div className="panel-header">
            <h2>Generated Schema</h2>
            <p>
              The JSON below is produced by reflecting the decorated class, not by manually
              maintaining a second schema file.
            </p>
          </div>

          {generatedSchema ? (
            <CodeSnippet code={JSON.stringify(generatedSchema, null, 2)} language="json" />
          ) : (
            <div className="issue-panel">
              <strong>Schema unavailable</strong>
              <p>{playgroundResult.error ?? "The source has not produced a valid schema yet."}</p>
              {playgroundResult.diagnostics.length ? (
                <ul className="issue-list">
                  {playgroundResult.diagnostics.map((diagnostic) => (
                    <li key={diagnostic}>{diagnostic}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </section>

        <section className="result-grid">
          <section className="panel form-panel">
            <div className="panel-kicker">Runtime / Composer</div>
            <div className="panel-header">
              <h2>Generated Editor</h2>
              <p>
                Once the class reflects successfully, the schema immediately drives the rendered
                editor below.
              </p>
            </div>

            {generatedSchema ? (
              <DefinitionComposer
                key={generatedSchema.type}
                schema={generatedSchema}
                runtime={demoRuntime}
                onSave={(document) => {
                  setSavedDocument(document);
                }}
              />
            ) : (
              <div className="issue-panel empty-state">
                <strong>Editor unavailable</strong>
                <p>Fix the definition source above to generate a schema, then the live editor will appear.</p>
              </div>
            )}
          </section>

          <section className="panel saved-panel">
            <div className="panel-kicker">Persistence / Payload</div>
            <div className="panel-header">
              <h2>Saved Result</h2>
              <p>The normalized document emitted by the generated editor appears here.</p>
            </div>

            <CodeSnippet
              code={
                savedDocument
                  ? JSON.stringify(savedDocument, null, 2)
                  : '{\n  "message": "No definition saved yet."\n}'
              }
              language="json"
            />
          </section>
        </section>
      </main>
    </div>
  );
}
