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

## Usage rules
- Focus outline: the global focus outline uses `--emerald`. On dark surfaces (`.ed-footer`, `.site-footer`, dark navigation) it is `--emerald-soft`. On the `--dark-emerald` footer that is 11.33:1.
- Touch targets: the header links and the footer links of the text pages, and the Termos and Privacidade links in the home footer, are at least 44px tall (`min-height: 2.75rem` or `44px`) without enlarging the text.
- Article reading width: paragraphs and lists in text pages are at most `50ch` wide, which measured about 64 to 70 characters per line on average and 75 at most at 768 and 1280 px.
- Hero main action: the first action in the home hero ("Quero meu diploma", `.sb-hero-primary-btn`) is a link styled as the primary button. It measures 215.4 by 46 px at 360 and 1440 px, with a `--emerald` #0b5d43 fill and no underline. Its touch target is 46px tall. Its focus outline is the global one, 2px `--emerald` with a 2px offset.
