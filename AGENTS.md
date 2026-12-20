<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:bujji-frameflow-rules -->
# Bujji — Frameflow & MakeMyInvites Motion Pipeline

This workspace also includes **Bujji-AE-Automaker** under `tools/bujji-ae-automaker/`, adapted for **MakeMyInvites** using the **Frameflow** browser-native motion graphics engine (`frameflow-html-v1` & `frameflow-v1`).

> **Engine Policy**: Prefer standalone **Frameflow** bundles (`template.html` + `manifest.json` + `preview.mp4` + `thumbnail.jpg`), or modular `manifest.json` + `assets/` + `audio/` + `fonts/` for new templates.

## Installed Workspace Skills (`.agents/skills/`)
- `frameflow-template`
- `frameflow-template-maker`
- `frameflow-template-fixer`
- `frameflow-motion-designer`
- `frameflow-from-video`
- `frameflow-sfx-adder`
- `celitepro-template`

## Key Rules & Uploader
1. **Strict Scope Separation**:
   - When working on the Next.js app, touch only the relevant app files (`src/`, `scripts/`, etc.).
   - When working on Bujji/Frameflow tools, touch only `tools/bujji-ae-automaker/`.
   - When creating or editing a template, touch only that template's builder and bundle folder.
2. **Pure Per-Template HTML & Portability**:
   - Keep builder scripts portable using `import.meta.url` relative paths — never hardcode user-specific paths like `C:/Users/...` or `D:/AEAI/...`.
   - Embed default template photos/logos/textures as compressed base64 data URLs inside `template.html` so `srcDoc` sandboxes have zero broken relative URLs.
3. **Speed-Graph Animation & 60fps Canvas Architecture**:
   - Use high-influence cubic-bezier Speed-Graph curves (`bezier(0.88, 0, 0.12, 1)`, exponential decelerations, damped spring pops) instead of flat linear or generic smoothstep easing.
   - Pre-render blurred bokeh objects, glows, and soft photo tiles into cached offscreen `<canvas>` sprites once instead of running per-frame `ctx.filter = "blur(...)"`.
4. **Asset Ingestion & Dense Video Analysis**:
   - When recreating a video MP4 reference, inspect `fps=4` timestamped contact sheets before coding.
   - Generate clean AI assets via `tools/bujji-ae-automaker/scripts/generate_asset.py` rather than slicing scraps from screenshots.
5. **Cloud Upload (`MakeMyInvites Uploader`)**:
   - Node uploader: `node tools/bujji-ae-automaker/gui/makemyinvites_uploader.js <template_folder_path> [--dry-run]`
   - Python uploader: `python tools/bujji-ae-automaker/gui/makemyinvites_uploader.py <template_folder_path> [--dry-run]`
   - Loads `.env.local` / `.env` from the repo root, uploads assets to Cloudflare R2 (`CLOUDFLARE_R2_BUCKET_NAME`, default `makemyinvites`), and syncs the `public.templates` row in Supabase (`slug`, `name`, `description`, `r2_path`, `thumbnail_url`, `price`, optional `category_id`).
<!-- END:bujji-frameflow-rules -->
