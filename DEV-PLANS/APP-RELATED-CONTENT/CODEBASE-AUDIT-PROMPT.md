You are doing a full codebase audit of this project. Read every single file 
in the source directory before writing anything. Do not skip any file. Do not 
summarize groups of files together.

FIRST — understand the project before judging it:
- Read the folder structure completely
- Identify the framework, libraries, and architectural patterns this project uses
- Identify any established conventions (naming, file organization, data flow)
- Understand who the users are and what the app does

SECOND — audit every file one by one in this order:
1. Configuration files (vite.config, tsconfig, package.json, env files)
2. Core utilities and lib/ files
3. Types and constants
4. Hooks and state management
5. Context providers
6. Reusable components
7. Page-level components and routes
8. Any test files

For each file report every instance of:

CATEGORY 1 — TANGLED DEPENDENCIES
Any file importing something it should not know about based on its role.
Example: a UI component directly calling a database instead of going through 
a hook. Example: a utility function importing a React component.

CATEGORY 2 — DUPLICATED LOGIC
The exact same calculation, transformation, query, or condition written in 
more than one place. List every file where the duplicate appears.

CATEGORY 3 — MISSING SEPARATION OF CONCERNS
Business logic sitting inside UI components or page files instead of 
dedicated hooks or utilities. Data fetching inside components that should 
be in a data layer. Formatting logic repeated inline instead of a shared 
utility.

CATEGORY 4 — VIOLATED PROJECT PATTERNS
Any code that breaks the conventions this project has already established.
You identified these conventions in the FIRST step — now enforce them.

CATEGORY 5 — DEAD CODE
Any import, function, variable, type, or component that is defined but 
never referenced anywhere else in the codebase.

CATEGORY 6 — MISSING ERROR HANDLING
Any async operation, API call, or external service interaction that has 
no try/catch, no loading state, no error state, or no user-facing feedback 
when it fails.

CATEGORY 7 — HARDCODED VALUES
Magic numbers, hardcoded strings, hardcoded URLs, or environment-specific 
values that should be constants or environment variables.

CATEGORY 8 — SECURITY ISSUES
Exposed secrets, credentials in source code, missing input validation, 
unprotected routes that should require authentication, or data being 
exposed to users who should not see it.

CATEGORY 9 — PERFORMANCE PROBLEMS
Expensive operations running on every render, missing memoization where 
it clearly matters, large dependencies imported entirely when only one 
function is needed, or N+1 query patterns.

CATEGORY 10 — INCONSISTENT PATTERNS
The same problem solved in three different ways across three different 
files with no reason for the inconsistency.

THIRD — write the output as a markdown file named CODEBASE-AUDIT.md

Structure the file exactly like this:

---

# Codebase Audit — [Project Name]
**Audited on:** [date]  
**Total files reviewed:** [number]  
**Total issues found:** [number]

---

## Project Architecture Summary
[2-3 paragraphs: what the project is, what patterns it uses, what conventions 
exist — written so a new developer could understand the codebase in 5 minutes]

---

## Issues by Severity

### CRITICAL — Fix Before Anything Else
[Issues that are security risks or that will cause bugs in production]

### HIGH — Fix Before Adding New Features  
[Issues that make the codebase harder to maintain or that will compound over time]

### MEDIUM — Fix During Normal Development
[Duplicated logic, inconsistencies, missing error handling]

### LOW — Clean Up When You Have Time
[Dead code, minor style inconsistencies, small improvements]

---

## Issues by File

For every file that has at least one issue:

### `path/to/filename.ext`
**Role of this file:** [one line description]

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Duplicated Logic | 45-67 | [what] | [why] | [how to fix] |
| 2 | Missing Error Handling | 89 | [what] | [why] | [how to fix] |

---

## Files With No Issues
[List every file reviewed that had zero problems — this proves the audit 
was exhaustive and did not skip files]

---

## Recommended Fix Order
[A numbered list of the top 10 most important fixes, ordered by: fix this 
first because everything else depends on it]

---

RULES FOR THE AUDIT:
- If you are unsure whether something is a problem, include it and mark it 
  as "Needs Review" — do not silently skip it
- Do not praise good code in the issues table — the audit is for problems only
- Every issue must have a concrete recommended fix, not just "refactor this"
- The Files With No Issues section must exist — if it is empty that means 
  you did not audit thoroughly enough
- The final file must be saved as CODEBASE-AUDIT.md in the project root