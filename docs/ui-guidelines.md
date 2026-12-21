# UI guidelines: buttons, labels and badges

Use the shared components. Do not write one-off button, badge or pill styles in a feature.

## Buttons (`src/components/ui/Button.tsx`)

| Variant | Looks like | Use for | Example |
|---|---|---|---|
| `primary` | Solid green | The ONE main action of a screen or dialog | Save, Add student, Approve |
| `secondary` | White, outlined | Other actions | Edit, Cancel, Mark all present |
| `soft` | Green text, no border. Green tint on hover | Opening or viewing something | View |
| `ghost` | Grey text | Low-priority actions | Back, Dismiss |
| `danger` | Red outline | Destructive actions | Reject, Suspend |

Rules
- One `primary` button per view or dialog.
- Edit and View must look different: Edit is `secondary` with a pencil icon, View is `soft` with an eye icon.
- Use an icon plus text for common actions (Add, Edit, View). An icon-only button needs an `aria-label`.
- In a list or table, add the item name to the label for screen readers: `aria-label={`View ${name}`}`.
- Use size `md` (40px) for main actions and on phones. Size `sm` (32px) is for rows in tables.
- A link that must look like a button uses `buttonClass(variant, size)`, not a new style.
- Hover, press and disabled states come from the component. Do not override them.
- Motion is 150 ms and is switched off automatically for users who prefer reduced motion.

## Status pills (`StatusPill`)

For the state of something (Active, Overdue, Locked). Always dot + text, never colour alone.
Tones: `ok` (good), `warn` (needs attention soon), `danger` (problem), `neutral` (inactive or unknown).

## Badges (`Badge`)

For a count or a very short label (14, New), for example the overdue count in the menu.
- Use `tone` for meaning. Use `solid` only when the badge sits on top of an icon.
- A badge is not a status. Use a `StatusPill` for that.

## Colours

Use the tokens in `src/app/globals.css` (`brand`, `ok`, `warn`, `danger`, `neutral`, `muted`, `line`). Do not hard-code hex colours in components.