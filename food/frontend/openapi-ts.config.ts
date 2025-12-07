import { defineConfig } from "@hey-api/openapi-ts";
import path from "node:path";

const inputSpecEnv = process.env.OPENAPI_SPEC;
const outputDirEnv = process.env.OPENAPI_TS_OUT;

const resolveSpecPath = (specPath?: string) => {
  if (!specPath) {
    return path.resolve(process.cwd(), "openapi.json");
  }

  if (path.isAbsolute(specPath)) {
    return specPath;
  }

  if (specPath.startsWith("./") || specPath.startsWith("../")) {
    return path.resolve(process.cwd(), specPath);
  }

  return path.resolve(process.cwd(), "..", "..", specPath);
};

const resolveOutputPath = (dirPath?: string) => {
  const target = dirPath ?? "generated_openapi";
  return path.isAbsolute(target) ? target : path.resolve(process.cwd(), target);
};

export default defineConfig({
  input: resolveSpecPath(inputSpecEnv),
  output: resolveOutputPath(outputDirEnv),
  plugins: ["@tanstack/react-query"],
});
