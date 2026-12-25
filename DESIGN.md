# Landing page design
The existing palette lives in `src/styles/globals.css`. Layout.astro loads both font families.
| Use | Existing tokens |
| --- | --- |
| Page and raised surfaces | `--bg` #f7f5f0, `--bg-surface` #ffffff |
| Text and secondary text | `--ink` #0b1324, `--ink-soft` #263147, `--muted` #667085 |
| Links, hover and dark sections | `--emerald` #0b5d43, `--emerald-hover` #084833, `--dark-emerald` #0a1f1b |
| Light green accents | `--emerald-tint` #ebf5f1, `--emerald-soft` #9ce0c4 |
| Gold details | `--gold` #c99212, `--gold-bright` #e3ab1f, `--gold-soft` #f5d887 |
| Dividers | `--line` and `--line-strong`, ink at 10% and 16% opacity |

Headings and the wordmark use Plus Jakarta Sans. Body text uses DM Sans at weight 500 with a system sans-serif fallback. The home navigation scales its 40-unit inset and 30-unit link gap with `--n`. The existing 404 page uses a 24px inset and a 12px gap. Text pages reuse the 24px inset, allow headings to wrap and use one column for reading.
