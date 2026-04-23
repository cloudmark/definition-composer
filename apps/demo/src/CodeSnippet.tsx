import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

export interface CodeSnippetProps {
  code: string;
  language: string;
  compact?: boolean;
}

export function CodeSnippet({ code, language, compact = false }: CodeSnippetProps) {
  return (
    <div className={compact ? "code-block compact-code" : "code-block"}>
      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: "16px",
          background: "transparent",
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          overflowWrap: "anywhere",
          fontSize: compact ? "0.82rem" : "0.87rem",
          lineHeight: 1.55,
          borderRadius: "0",
        }}
        codeTagProps={{
          style: {
            fontFamily: '"IBM Plex Mono", monospace',
          },
        }}
        wrapLongLines
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
