# @your-org/claude-skills

Custom Claude instructions, commands, prompts, and agents for your team.

## Quick Start

```bash
# Install everything to current project
npx @your-org/claude-skills --all

# For private GitHub packages
npx @your-org/claude-skills@latest --registry=https://npm.pkg.github.com --all
```

## Installation Options

```bash
# Interactive mode
npx @your-org/claude-skills

# Install specific components
npx @your-org/claude-skills --skills      # CLAUDE.md only
npx @your-org/claude-skills --commands    # Slash commands
npx @your-org/claude-skills --prompts     # Prompt templates
npx @your-org/claude-skills --agents      # Agent configs
npx @your-org/claude-skills --all         # Everything

# Global installation (home directory)
npx @your-org/claude-skills --all --global
```

## Managing Updates

```bash
# Check for updates and apply
npx @your-org/claude-skills --update

# View installation status
npx @your-org/claude-skills --status

# Remove installed files
npx @your-org/claude-skills --uninstall
```

## What Gets Installed

```
.claude/
├── CLAUDE.md                    # Combined project instructions
├── .skills-manifest.json        # Tracks installed version
├── commands/
│   ├── review.md               # /review - Code review
│   ├── test.md                 # /test - Generate tests
│   ├── refactor.md             # /refactor - Improve code
│   ├── doc.md                  # /doc - Documentation
│   └── commit.md               # /commit - Commit messages
├── prompts/
│   ├── architect.md            # System design
│   ├── security-audit.md       # Security review
│   └── debugger.md             # Debugging help
└── agents/
    ├── code-reviewer/
    │   ├── agent.md
    │   └── config.json
    └── test-writer/
        ├── agent.md
        └── config.json
```

## Repository Structure

```
claude-skills/
├── package.json
├── README.md
├── bin/
│   └── install.mjs
├── skills/                      # → CLAUDE.md
│   ├── coding-standards.md
│   ├── code-review.md
│   └── ...
├── commands/                    # → .claude/commands/
├── prompts/                     # → .claude/prompts/
└── agents/                      # → .claude/agents/
```

## Private Package Setup

### One-time setup for team members

```bash
# Option 1: GitHub CLI (recommended)
gh auth login

# Option 2: Manual .npmrc
echo "@your-org:registry=https://npm.pkg.github.com" >> ~/.npmrc
echo "//npm.pkg.github.com/:_authToken=YOUR_GITHUB_PAT" >> ~/.npmrc
```

### Publishing updates

```bash
npm version patch   # or minor, major
git push --tags     # Triggers GitHub Actions publish
```

## CI/CD Integration

Add to your project setup scripts:

```json
{
  "scripts": {
    "postinstall": "npx @your-org/claude-skills --all",
    "claude:update": "npx @your-org/claude-skills --update"
  }
}
```

Or in CI:

```yaml
- name: Setup Claude Skills
  run: npx @your-org/claude-skills@latest --all
```