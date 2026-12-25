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
- Hero main action: the first action in the home hero ("Quero meu diploma", `.sb-hero-primary-btn`) is a link styled as the primary button, so its `href` still leads to the registration section when the script has not started. It is 46px tall, which is also its touch target, with a `--emerald` fill, `--emerald-hover` on hover and no underline. Its focus outline is the global one.
- Muted display text: large text that stays quiet next to the content (the step numbers that are not open, the first half of the footer signature) uses `--muted`. It is the lightest palette colour that keeps 3:1 for large text on both surfaces: 4.97:1 on `--bg-surface` and 3.73:1 on `--ink`.
- Price shortcut: up to 900px wide the navigation links are hidden, so the two story blocks of the home show a "Ver preço" link (`.sb-price-jump`) under the header action, at the right edge. It leads to `#preco` and moves the focus there. It is on screen from the top of the page to the last screen of the second story block, and scrolls away with that screen. The visible link is 24px tall with an 8px corner radius and 13px text, and its touch target is 44px. It is `--bg-surface` with `--ink` text and a `--line-strong` border, and turns `--emerald` on hover. Under the dark header it is `--ink` with `--bg-surface` text and a `--muted` border, and turns `--emerald-soft` on hover. Its focus outline is drawn inside the link, because an outer one would go behind the header.
- Narrow header: at 349px and below the header action drops its arrow, and the header and the action each take 10px of side padding, which keeps the whole button inside a 320px screen.
