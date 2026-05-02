import { readFile } from "node:fs/promises";
import { SignalForge } from "./pipeline.js";

const [, , command, ...args] = process.argv;
const system = new SignalForge();

if (command === "ingest") {
  const project = getArg(args, "--project") ?? "Default Project";
  const inlineNote = getArg(args, "--note");
  const noteFile = getArg(args, "--file");
  const note = inlineNote ?? (noteFile ? await readFile(noteFile, "utf8") : "");

  if (!note.trim()) {
    fail("Provide --note \"...\" or --file path/to/note.txt");
  }

  const result = await system.ingest(project, note);
  print(result.brief);
} else if (command === "brief") {
  const projectName = getArg(args, "--project");
  const question = getArg(args, "--question") ?? "What should happen next?";
  const state = await system.state();
  const project = state.projects.find((item) => item.name.toLowerCase() === projectName?.toLowerCase()) ?? state.projects[0];

  if (!project) {
    fail("No project exists yet. Run npm run ingest first.");
  }

  const brief = await system.createBrief(project.id, question);
  print(brief);
} else {
  fail("Usage: npm run ingest -- --project \"Name\" --note \"...\" or npm run brief -- --project \"Name\"");
}

function getArg(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;

  const values = args.slice(index + 1).filter((value, valueIndex) => {
    const originalIndex = index + 1 + valueIndex;
    return !value.startsWith("--") && args.slice(index + 1, originalIndex).every((item) => !item.startsWith("--"));
  });

  return values.length > 0 ? values.join(" ") : undefined;
}

function print(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
