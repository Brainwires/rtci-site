// Read-only access to one tagged release of a git repository, without a checkout: every file is
// read with `git show <tag>:<path>`, so the working tree of the clone (its branch, local edits)
// never leaks into the generated pages.

/** A git repository at one tag. */
export class TaggedSource {
  #files: Set<string> | undefined;
  #cache = new Map<string, string>();

  constructor(readonly dir: string, readonly tag: string) {}

  async #git(args: string[]): Promise<string> {
    const out = await new Deno.Command("git", {
      args: ["-C", this.dir, ...args],
      stdout: "piped",
      stderr: "piped",
    }).output();
    if (!out.success) {
      throw new Error(
        `git ${args.join(" ")} in ${this.dir}: ${new TextDecoder().decode(out.stderr).trim()}`,
      );
    }
    return new TextDecoder().decode(out.stdout);
  }

  /** The commit the tag points at. */
  async commit(): Promise<string> {
    return (await this.#git(["rev-parse", `${this.tag}^{commit}`])).trim();
  }

  /** Every file path in the tagged tree. */
  async files(): Promise<Set<string>> {
    if (!this.#files) {
      const list = await this.#git(["ls-tree", "-r", "--name-only", this.tag]);
      this.#files = new Set(list.split("\n").filter(Boolean));
    }
    return this.#files;
  }

  async has(path: string): Promise<boolean> {
    return (await this.files()).has(path);
  }

  /** The file's text at the tag. A file git stores as a symlink is followed (one level). */
  async read(path: string): Promise<string> {
    const hit = this.#cache.get(path);
    if (hit !== undefined) return hit;
    let text = await this.#git(["show", `${this.tag}:${path}`]);
    const mode = (await this.#git(["ls-tree", this.tag, "--", path])).split(" ")[0];
    if (mode === "120000") {
      const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
      text = await this.read(normalize(dir ? `${dir}/${text.trim()}` : text.trim()));
    }
    this.#cache.set(path, text);
    return text;
  }
}

/** POSIX normalization of a `/`-joined path (`a/b/../c` → `a/c`). */
export function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") out.pop();
    else out.push(seg);
  }
  return out.join("/");
}
