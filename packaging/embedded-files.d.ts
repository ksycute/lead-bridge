// `import x from "./file" with { type: "file" }` in a Bun-compiled executable
// gives the embedded file's path.
declare module "*.tar.gz" {
  const path: string;
  export default path;
}
