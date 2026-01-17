#!/usr/bin/env node
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const CWD = process.cwd();
const PKG = JSON.parse(await fs.readFile(path.join(ROOT, "package.json"), "utf-8"));

const c = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  cyan: (s) => `\x1b[36m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

const prompt = (q) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => { rl.close(); r(a); }));
};

// Version tracking for updates
const MANIFEST_FILE = ".claude/.skills-manifest.json";

async function readManifest(dir) {
  try {
    return JSON.parse(await fs.readFile(path.join(dir, MANIFEST_FILE), "utf-8"));
  } catch { return null; }
}

async function writeManifest(dir, files) {
  const manifest = {
    package: PKG.name,
    version: PKG.version,
    installedAt: new Date().toISOString(),
    files
  };
  await fs.writeFile(path.join(dir, MANIFEST_FILE), JSON.stringify(manifest, null, 2));
}

async function getFiles(subdir) {
  try {
    const files = await fs.readdir(path.join(ROOT, subdir), { recursive: true });
    return files.filter((f) => f.endsWith(".md") || f.endsWith(".json"));
  } catch { return []; }
}

async function copyDir(srcSubdir, destDir, label) {
  const files = await getFiles(srcSubdir);
  if (!files.length) return [];
  
  console.log(`\n${c.cyan(label)} → ${c.dim(destDir)}\n`);
  await fs.mkdir(destDir, { recursive: true });
  
  const copied = [];
  for (const file of files) {
    const src = path.join(ROOT, srcSubdir, file);
    const dest = path.join(destDir, file);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
    copied.push(path.relative(CWD, dest));
    console.log(`  ${c.green("✓")} ${file}`);
  }
  return copied;
}

async function combineSkills(destFile) {
  const files = await getFiles("skills");
  if (!files.length) return [];
  
  console.log(`\n${c.cyan("Project Instructions")} → ${c.dim(destFile)}\n`);
  
  let content = `# Project Instructions\n\n`;
  content += `<!-- Installed by ${PKG.name}@${PKG.version} -->\n`;
  content += `<!-- Run: npx ${PKG.name} --update to check for updates -->\n\n`;
  
  for (const file of files.filter(f => f.endsWith(".md"))) {
    const text = await fs.readFile(path.join(ROOT, "skills", file), "utf-8");
    content += `${text}\n\n---\n\n`;
    console.log(`  ${c.green("✓")} ${file}`);
  }
  
  await fs.mkdir(path.dirname(destFile), { recursive: true });
  await fs.writeFile(destFile, content.trim());
  console.log(`  ${c.green("→")} Created ${c.cyan("CLAUDE.md")}`);
  return [path.relative(CWD, destFile)];
}

async function install(baseDir, opts = {}) {
  const claudeDir = path.join(baseDir, ".claude");
  const allFiles = [];
  
  if (opts.all || opts.skills) {
    allFiles.push(...await combineSkills(path.join(claudeDir, "CLAUDE.md")));
  }
  if (opts.all || opts.commands) {
    allFiles.push(...await copyDir("commands", path.join(claudeDir, "commands"), "Commands"));
  }
  if (opts.all || opts.prompts) {
    allFiles.push(...await copyDir("prompts", path.join(claudeDir, "prompts"), "Prompts"));
  }
  if (opts.all || opts.agents) {
    allFiles.push(...await copyDir("agents", path.join(claudeDir, "agents"), "Agents"));
  }
  
  await writeManifest(baseDir, allFiles);
  return allFiles;
}

async function checkUpdate(baseDir) {
  const manifest = await readManifest(baseDir);
  if (!manifest) {
    console.log(`\n${c.yellow("No installation found.")} Run without --update to install.\n`);
    return;
  }
  
  console.log(`\n${c.cyan("Checking for updates...")}\n`);
  console.log(`  Installed: ${c.dim(manifest.package)}@${c.yellow(manifest.version)}`);
  console.log(`  Available: ${c.dim(PKG.name)}@${c.green(PKG.version)}`);
  
  if (manifest.version === PKG.version) {
    console.log(`\n${c.green("✓")} Already up to date!\n`);
    return;
  }
  
  const answer = await prompt(`\nUpdate to ${PKG.version}? (y/N): `);
  if (answer.toLowerCase() !== "y") {
    console.log("\nCancelled.\n");
    return;
  }
  
  // Re-install with same options (all)
  await install(baseDir, { all: true });
  console.log(`\n${c.green("✓")} Updated to ${PKG.version}!\n`);
}

async function showStatus(baseDir) {
  const manifest = await readManifest(baseDir);
  if (!manifest) {
    console.log(`\n${c.yellow("No installation found.")}\n`);
    return;
  }
  
  console.log(`\n${c.bold("Installation Status")}\n`);
  console.log(`  Package:   ${manifest.package}`);
  console.log(`  Version:   ${manifest.version}`);
  console.log(`  Installed: ${manifest.installedAt}`);
  console.log(`  Files:     ${manifest.files.length}`);
  console.log(`\n${c.dim("Files:")}`);
  manifest.files.forEach(f => console.log(`    ${f}`));
  console.log();
}

async function uninstall(baseDir) {
  const manifest = await readManifest(baseDir);
  if (!manifest) {
    console.log(`\n${c.yellow("No installation found.")}\n`);
    return;
  }
  
  const answer = await prompt(`\nRemove ${manifest.files.length} files? (y/N): `);
  if (answer.toLowerCase() !== "y") {
    console.log("\nCancelled.\n");
    return;
  }
  
  for (const file of manifest.files) {
    try {
      await fs.unlink(path.join(baseDir, file));
      console.log(`  ${c.red("✗")} ${file}`);
    } catch {}
  }
  
  await fs.unlink(path.join(baseDir, MANIFEST_FILE)).catch(() => {});
  console.log(`\n${c.green("✓")} Uninstalled.\n`);
}

async function main() {
  console.log(`\n${c.bold(c.cyan("🤖 Claude Skills"))} ${c.dim(`v${PKG.version}`)}\n`);
  
  const args = process.argv.slice(2);
  const flags = new Set(args);
  const isGlobal = flags.has("--global") || flags.has("-g");
  const baseDir = isGlobal ? (process.env.HOME || process.env.USERPROFILE) : CWD;
  
  // Commands
  if (flags.has("--update") || flags.has("-u")) {
    return checkUpdate(baseDir);
  }
  if (flags.has("--status") || flags.has("-s")) {
    return showStatus(baseDir);
  }
  if (flags.has("--uninstall") || flags.has("--remove")) {
    return uninstall(baseDir);
  }
  if (flags.has("--help") || flags.has("-h")) {
    console.log(`Usage: npx ${PKG.name} [options]\n`);
    console.log("Install Options:");
    console.log("  --all, -a        Install everything");
    console.log("  --skills         Install CLAUDE.md only");
    console.log("  --commands       Install commands only");
    console.log("  --prompts        Install prompts only");
    console.log("  --agents         Install agents only");
    console.log("  --global, -g     Install to home directory\n");
    console.log("Management:");
    console.log("  --update, -u     Check and apply updates");
    console.log("  --status, -s     Show installation status");
    console.log("  --uninstall      Remove installed files\n");
    return;
  }
  
  // Installation flags
  const opts = {
    all: flags.has("--all") || flags.has("-a"),
    skills: flags.has("--skills"),
    commands: flags.has("--commands"),
    prompts: flags.has("--prompts"),
    agents: flags.has("--agents"),
  };
  
  const hasOpts = Object.values(opts).some(Boolean);
  
  if (hasOpts) {
    await install(baseDir, opts);
    console.log(`\n${c.green("✓")} Installation complete!\n`);
    return;
  }
  
  // Interactive mode
  console.log("What would you like to install?\n");
  console.log("  1) Everything (skills + commands + prompts + agents)");
  console.log("  2) Skills only (CLAUDE.md)");
  console.log("  3) Commands only");
  console.log("  4) Prompts only");
  console.log("  5) Agents only");
  console.log("  6) Cancel\n");
  
  const choice = await prompt("Select option (1-6): ");
  
  switch (choice.trim()) {
    case "1": await install(baseDir, { all: true }); break;
    case "2": await install(baseDir, { skills: true }); break;
    case "3": await install(baseDir, { commands: true }); break;
    case "4": await install(baseDir, { prompts: true }); break;
    case "5": await install(baseDir, { agents: true }); break;
    default: console.log("\nCancelled.\n"); return;
  }
  
  console.log(`\n${c.green("✓")} Installation complete!`);
  console.log(`${c.dim(`Run: npx ${PKG.name} --update to check for updates`)}\n`);
}

main().catch(console.error);