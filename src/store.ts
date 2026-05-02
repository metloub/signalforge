import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { AppState, Project } from "./types.js";
import { createId, nowIso } from "./ids.js";

const emptyState = (): AppState => ({
  projects: [],
  notes: [],
  memories: [],
  actions: [],
  briefs: []
});

export class Store {
  constructor(private readonly filePath: string) {}

  async read(): Promise<AppState> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      return { ...emptyState(), ...JSON.parse(raw) };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") return emptyState();
      throw error;
    }
  }

  async write(state: AppState): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(state, null, 2)}\n`);
  }

  async update(mutator: (state: AppState) => void | Promise<void>): Promise<AppState> {
    const state = await this.read();
    await mutator(state);
    await this.write(state);
    return state;
  }

  async findOrCreateProject(name: string): Promise<Project> {
    const cleanName = name.trim() || "Default Project";
    let found: Project | undefined;

    await this.update((state) => {
      found = state.projects.find((project) => project.name.toLowerCase() === cleanName.toLowerCase());
      if (!found) {
        const timestamp = nowIso();
        found = {
          id: createId("proj"),
          name: cleanName,
          summary: "No summary yet.",
          createdAt: timestamp,
          updatedAt: timestamp
        };
        state.projects.push(found);
      }
    });

    return found!;
  }
}
