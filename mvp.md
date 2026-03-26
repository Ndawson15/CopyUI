You want one app that combines:

Paste component code and render it
Paste a website URL and extract a component from it
Edit and copy the output

That is a real MVP path, but only if you keep it brutally scoped.

What you are building:

CopyUI
A dev utility that lets users paste code or inspect a live website, isolate a UI section, and turn it into reusable component code.

Core MVP definition

The MVP is not:

a full visual builder
a full website cloner
a design tool
a multi-framework converter
an AI agent that magically fixes anything

The MVP is:

code input mode
website inspect mode
component preview
basic cleanup
copyable output

Product structure

You need three core workflows.

Workflow 1: Paste code

User pastes React or JSX component code
App renders it in a safe preview environment
User sees the component immediately
User copies cleaned output

Workflow 2: Paste website URL

User enters a public URL
App loads a safe snapshot or parsed DOM
User hovers and selects a visible section
App extracts the selected element
App converts it into usable JSX/HTML-ish component code
User previews and copies it

Workflow 3: Edit and reuse

User can tweak basic props or text
User can re-copy output
User can optionally save it locally or to account later

What you need technically

Frontend

Next.js
TypeScript
Tailwind CSS
shadcn/ui
Monaco Editor or CodeMirror for code editing
React frame/preview panel
DOM overlay selector for website mode

Backend

Next.js API routes or separate Node backend
TypeScript
URL fetch/parsing service
component extraction pipeline
optional AI cleanup pipeline

Rendering and sandboxing

iframe sandbox for safe component rendering
isolated preview runtime
restricted evaluation layer for pasted code
preloaded React environment
preloaded Tailwind styles
optional preloaded common UI components

Parsing and transformation

Babel parser for JSX/TSX
recast or Babel transform tools for AST manipulation
htmlparser2 or cheerio for DOM extraction
postcss for style normalization if needed

Website capture / DOM analysis
You need one of these approaches.

Option A

Playwright
load page
inspect DOM
take snapshot
return cleaned HTML structure for selected element

Option B

fetch HTML directly
parse DOM
weaker for JS-heavy websites
faster for MVP but less reliable

The correct answer is Playwright if you want this to feel real.

Storage
For MVP you can skip accounts entirely.
If you want persistence:

PostgreSQL
Prisma
store saved snippets
store extracted components
store recent URLs

Hosting

Vercel for frontend
Railway, Fly, Render, or a small VPS for Playwright jobs
Neon or Supabase for DB if needed

Core MVP features in depth

Code Paste Mode

What it does

accepts pasted React/JSX component code
renders instantly in preview panel
supports common Tailwind classes
detects obvious errors
lets user copy cleaned code

What you need

code editor
JSX parser
safe eval/render layer
error handling UI
formatting pass before copy

What to support

functional components
inline JSX
Tailwind className usage
simple props like children, variant, size

What not to support yet

full npm dependency resolution
arbitrary imports from user machines
complex app state
server components
multi-file projects
Website URL Mode

What it does

accepts a public website URL
loads the page in a controlled environment
lets user hover over sections
visually highlights DOM blocks
user clicks one block
app extracts that block
transforms it into reusable component markup/code

What you need

URL input
backend browser session via Playwright
DOM traversal logic
element selector overlay
HTML extraction
cleanup pipeline

How selection should work

user enters URL
app loads page screenshot or live proxy view
hover outlines candidate blocks
click selects target block
selection returns:
tag structure
classes
text
inline styles if unavoidable
child hierarchy

What not to promise

perfect recreation
exact framework conversion
every website works
pixel-perfect results
Extraction Pipeline

This is the hard part.

Input

selected DOM element
child nodes
computed classes if available
text content
attributes
layout structure

Output

cleaned JSX or HTML-like component code
simplified class structure
optionally Tailwind-friendly output if possible

Phases

strip scripts
strip irrelevant attributes
flatten junk wrappers where safe
normalize class names
convert HTML attributes to JSX where needed
optionally generate a wrapper function component

Example output

export default function ExtractedCard() {
  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold">Title</h3>
      <p className="text-sm text-muted-foreground">Description text</p>
      <button className="mt-4 rounded-md bg-black px-4 py-2 text-white">
        Get started
      </button>
    </div>
  )
}
Preview Panel

What it does

shows rendered component immediately
updates after extraction or code edits
shows errors clearly

What you need

split layout
preview iframe
error boundary
syntax-safe re-rendering
refresh button

UI layout

left panel: input/editor or extracted DOM details
center or right: live preview
top bar: mode switcher
bottom or side: copy actions
Cleanup and Copy

What it does

formats the code
strips junk
gives copy options

Copy options for MVP

Copy JSX
Copy HTML

Later

Copy as React component
Copy as Tailwind version
Copy as plain HTML/CSS skeleton

Do not add framework-specific export yet.
React, Next, and Vite do not need separate output in MVP.

Basic Edit Mode

What it does

lets user edit text
lets user adjust class names
optionally swap simple props

What you need

direct code editing
re-preview after edits
optional mini controls for:
text content
button labels
className fields

Do not build a visual canvas.
That is how this becomes six months of failure.

User flows

Flow A: pasted component

open app
choose Paste Code
paste JSX
preview renders
fix any errors
click Copy JSX

Flow B: extracted website section

open app
choose Extract from URL
paste URL
page loads
hover over page sections
click section
extracted code appears
preview renders extracted result
user clicks Copy JSX

Flow C: quick cleanup

paste code or extract section
edit code in editor
preview updates
copy final output

Core pages

Landing page
simple headline
one demo
CTA into app
App page
mode switcher:
Paste Code
Extract from URL
main workspace
Extraction result page or panel
selected element summary
cleaned output
preview
copy action
Error state
unsupported code
blocked website
extraction failed
preview failed

MVP UI components you need

Using shadcn/ui:

Button
Input
Textarea
Card
Tabs
Dialog
Alert
Badge
ScrollArea
Separator
Tooltip
Skeleton

Other UI pieces

code editor
iframe preview
selection overlay
split pane layout

Backend services you need

Code render service
validate JSX
transform code
prepare preview bundle
Website fetch service
load website safely
block dangerous resources where possible
retrieve DOM
Element extraction service
identify selected node
serialize subtree
clean result
Formatting service
prettier
JSX cleanup
HTML to JSX conversion
Optional AI cleanup service
Use this only as enhancement, not core dependency.
AI can:
simplify structure
rename component
clean noisy markup

AI should not be required for the app to work.

Database schema if you add accounts later

Users

id
email or auth_id
created_at

Projects

id
user_id
name
type
source_url nullable
source_code nullable
created_at
updated_at

Components

id
project_id
name
raw_input
cleaned_output
mode
preview_status
created_at

Recent extractions

id
user_id
source_url
selected_path
output_code
created_at

MVP without accounts is better.
Save locally in browser first.

Security and risk considerations

For pasted code

never eval raw code directly in main app context
always sandbox rendering
restrict dangerous globals
isolate in iframe

For website mode

many sites will block iframe embedding
dynamic sites may load poorly
some DOMs are disgusting
some sites are legally sensitive

So your messaging should be:

extract inspiration
reuse UI patterns
turn website sections into editable code

Not:

clone any website instantly

MVP scope you should actually build

Phase 1

Paste code mode
JSX render preview
Copy cleaned JSX
basic error handling

Phase 2

URL input
Playwright load
select DOM block
extract HTML
convert HTML to JSX
preview result

Phase 3

basic cleanup
save recent snippets locally
simple editing loop

That is enough for an MVP.
Anything beyond that is you procrastinating.

What you do not need for MVP

auth
billing
teams
collaboration
drag and drop canvas
design mode
Figma import
multi-framework export
AI chat
theme generator
animations library
npm package installer
private component marketplace

Success criteria for MVP

The MVP is done when a user can:

paste a React component and see it render
paste a website URL and select one visible section
get usable output code from that section
preview the result
copy the result in under one minute

That’s the bar.

Suggested build order

Set up Next.js, Tailwind, shadcn
Build the split-screen app shell
Add code editor
Add JSX preview sandbox
Add Copy JSX flow
Add URL mode UI
Add Playwright backend page loader
Add DOM selection overlay
Add extraction and HTML-to-JSX transform
Add formatting and cleanup
Add browser local save for recent snippets
Launch

Recommended first version tech stack

Next.js
TypeScript
Tailwind CSS
shadcn/ui
Monaco Editor
Playwright
Babel parser
recast
Prettier
optional Prisma + Postgres later

What the homepage should say

Headline
Copy UI that actually works

Subheadline
Paste a component or inspect a live website, preview it instantly, and copy usable code.

Primary CTA
Open app

That’s your product.