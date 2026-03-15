# AGENTS.md

This repository contains a simple Firefox console script for N26 banking automation. Since this is not a traditional software project, the guidelines below reflect its minimal nature.

## Build/Lint/Test Commands

This is a manual script project with no formal build system:
- **No build commands** - The script is meant to be pasted directly into Firefox's web developer console
- **No test framework** - No automated testing exists
- **No linting tools** - No code quality tools configured
- **No npm scripts** - No package.json or dependency management

## Code Style Guidelines

### File Structure
- Single JavaScript file (README.md contains the script)
- No source code directories or modular structure
- Script is self-contained and runs in browser console

### JavaScript Conventions
- Use vanilla JavaScript (no frameworks or libraries)
- Keep code concise for console execution
- Use `setTimeout` for random delays (1-5 seconds) as described in README
- Avoid external dependencies or imports

### Browser Console Usage
- Script must run in Firefox's web developer tools console
- Target: N26 banking inbox page
- Workflow: Click messages → Open div → Download file → Wait → Repeat

### Error Handling
- Minimal error handling expected (browser console environment)
- Use try-catch blocks sparingly if needed for robustness
- Assume N26 page structure remains consistent

### Naming Conventions
- Use descriptive variable names for DOM elements
- Follow standard JavaScript camelCase naming
- No strict naming conventions required (minimal codebase)

## Development Workflow

### Git Usage
- Basic Git operations only
- No formal branching strategy
- Commit changes as needed for script updates

### Script Updates
- Edit the README.md file directly
- Test manually in Firefox console
- No automated testing or validation

### Security Considerations
- Script runs in browser context
- No server-side code or API calls
- Handle N26 authentication through browser session

## Special Instructions

### AI Agent Behavior
- This is a **manual automation script**, not a software project
- No need for complex tooling or frameworks
- Focus on browser console compatibility
- Prioritize simplicity and reliability over code elegance

### Testing Approach
- Manual testing in Firefox browser
- Verify message clicking and file download functionality
- Test random wait timing (1-5 seconds)
- Check for N26 page structure changes

### Maintenance
- Update script if N26 page structure changes
- No version control beyond basic Git commits
- Document any script modifications in README.md

## Repository Status

- **Git repository**: Initialized but no commits
- **Branch**: master (default)
- **Remote**: Not configured
- **Structure**: Minimal - only README.md exists

This project is designed for personal use with N26 banking automation and follows minimal development practices.
