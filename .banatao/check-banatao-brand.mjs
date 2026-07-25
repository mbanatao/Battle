import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const configPath =
  process.env.BANATAO_BRAND_CONFIG ?? ".banatao/banatao-brand.config.json";

if (!existsSync(configPath)) {
  console.error(`Banatao brand config not found: ${configPath}`);
  process.exit(1);
}

const config = JSON.parse(readFileSync(configPath, "utf8"));
const failures = [];

for (const asset of config.requiredAssets) {
  const path = join(config.publicDirectory, asset);
  if (!existsSync(path)) failures.push(`Missing required asset: ${path}`);
}

const allowedExtensions = new Set([
  ".html",
  ".jsx",
  ".tsx",
  ".vue",
  ".svelte",
  ".astro",
]);

function collectFiles(directory, files = []) {
  if (!existsSync(directory)) return files;
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    const stats = statSync(path);
    if (stats.isDirectory()) collectFiles(path, files);
    else if (allowedExtensions.has(extname(path))) files.push(path);
  }
  return files;
}

const sourceFiles = config.sourceDirectories.flatMap((directory) =>
  collectFiles(directory),
);

const makerMarkFound = sourceFiles.some((path) => {
  const source = readFileSync(path, "utf8");
  return config.makerMarkSelectors.some((selector) => source.includes(selector));
});

if (!makerMarkFound) {
  failures.push(
    "No Banatao maker's mark found in application source. Add the footer mark.",
  );
}

if (failures.length > 0) {
  console.error("Banatao brand check failed:\n");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  `Banatao brand check passed (kit ${config.kitVersion}): assets and maker's mark found.`,
);
