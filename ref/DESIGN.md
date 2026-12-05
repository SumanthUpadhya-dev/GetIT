# DESIGN.md — Sneak Connect
## Premium Sports Footwear E-commerce Design System

> **Document purpose:** Primary visual and UX specification for designing and implementing the Sneak Connect e-commerce experience.
>
> **Reference source:** User-provided screenshot, “Sneak Connect” sports-shoes storefront (736 × 1307 px).
>
> **Product category assumed from the reference:** Sports footwear and sneakers. The brand name, product category, sample content and store propositions in this document are adapted from the supplied reference. Replace brand-specific content if the actual business differs.
>
> **Measurement convention:** The screenshot is a flattened image, not a design file. All pixel dimensions, HEX values, font identifications, breakpoints, spacing tokens, animation timings and responsive behaviours below are **design estimates or recommendations**, not recovered source values. Details explicitly described as visible are directly observable in the screenshot. Behaviour that cannot be seen in a static image is marked as inferred or proposed.

---

# 0. Reference analysis and evidence boundaries

## 0.1 What is directly visible

The reference is a long, desktop-oriented storefront composition for a sports footwear brand called **SNEAK CONNECT**. It uses a warm, off-white visual environment, black typography, muted beige surfaces, rounded containers, product photography and athletic lifestyle imagery.

The screenshot visibly contains:

1. A compact brand mark and wordmark at the upper-left of the hero.
2. A horizontal navigation row with Catalog, Brands, New Arrivals, Deals, About Us, and Shipping & Payment.
3. Account and cart actions at the upper-right; the cart displays a count of two.
4. A large, rounded hero panel with a warm beige background.
5. A large, uppercase, three-line headline: “SPORTS SHOES / FOR MOVEMENT / AND STYLE”.
6. A short supporting paragraph about premium sports footwear.
7. A long pill-shaped search field with a circular dark search action.
8. Popular category chips: Running, Basketball, Training, Lifestyle, New Arrivals.
9. A trust/social-proof panel with overlapping customer avatars, five gold stars and “10,000+ happy customers”.
10. A model/lifestyle photograph occupying much of the hero's right side.
11. A circular brand/movement seal near the upper-right of the hero.
12. A floating benefits panel with three rows: Original products, Fast delivery, Easy returns.
13. A Popular Models section with four product cards in one row.
14. Product-card labels, heart icons, isolated shoe imagery, names, categories, prices and circular cart actions.
15. A Collections and Benefits section with four image-led category cards: Running, Basketball, Training, Lifestyle.
16. A newsletter strip with an envelope icon, short offer copy, email field and dark Subscribe button.
17. A multi-column footer with brand description, social icons, customer links, company links, help links and support contact details.
18. A thin bottom legal row containing copyright, Privacy Policy, Terms of Service and Cookie Settings.

## 0.2 What can reasonably be inferred

The following are not verifiable from a static screenshot and must be treated as design intentions rather than facts:

- The navigation may open category pages or dropdown/mega menus.
- Search likely supports model, brand and category queries, but autocomplete and search-result behaviour are not visible.
- The account action likely opens sign-in or account pages.
- The cart action likely opens a cart page or drawer.
- Product cards likely link to product detail pages.
- Heart icons likely add products to a wishlist.
- Category cards likely navigate to collection landing pages.
- The carousel arrows likely move the product row horizontally.
- Buttons, cards, chips and links likely have hover, focus, pressed and loading states.
- The page is likely responsive, but the supplied image does not show tablet or mobile layouts.
- The screenshot's imagery, exact fonts, source assets and brand logo files are not available as editable source assets.

## 0.3 Recommended interpretation

Preserve the reference's recognisable character:

- Warm, premium, sport-lifestyle visual language.
- Strong black typographic hierarchy.
- Rounded beige hero canvas.
- Large lifestyle image paired with a text-led hero.
- Search and category shortcuts close to the top.
- Compact product cards with clean image areas.
- Image-led category collections.
- Clear trust, delivery and returns reassurance.
- Quiet, structured footer.

Improve the design for production by strengthening contrast, making search and filters more useful, defining real mobile patterns, ensuring accessible controls, and avoiding excessive floating overlays.

---

# 1. Design philosophy and visual direction

## 1.1 Design concept

**Direction:** Modern Athletic Premium — “performance meets everyday movement”.

Sneak Connect should feel like a confident specialist sneaker retailer: contemporary, energetic and credible, without looking like a discount marketplace or an overly technical sports dashboard.

The interface should combine:

- **Premium editorial presentation:** large photography, confident headlines, deliberate whitespace.
- **Retail clarity:** obvious product categories, visible prices, clear product status and straightforward purchasing.
- **Sporting energy:** athletic lifestyle imagery, movement-led messaging and purposeful accents.
- **Trust and convenience:** authenticity, delivery, returns and customer proof presented clearly.
- **Approachable minimalism:** warm neutrals, dark text and restrained decoration.

## 1.2 Brand personality

| Attribute | Direction |
|---|---|
| Premium | Refined, not extravagant |
| Athletic | Active, energetic, capable |
| Modern | Clean geometry and contemporary typography |
| Trustworthy | Clear policies, authentic product details |
| Inclusive | Product and lifestyle imagery across different users and activities |
| Practical | Fast discovery and low-friction checkout |

## 1.3 Design principles

1. **Product first:** footwear imagery, product names, variants and prices must remain easy to scan.
2. **One dominant message per section:** avoid competing headlines, banners and badges.
3. **Warm restraint:** use cream and stone surfaces as the canvas; use near-black for emphasis.
4. **Movement through imagery:** let photography communicate performance instead of decorating every area with motion effects.
5. **Consistent commerce patterns:** product cards, filters, cart actions and checkout controls must behave predictably.
6. **Trust at decision points:** show delivery, authenticity, sizing and returns information where it helps a purchase decision.
7. **Mobile is a first-class layout:** do not simply shrink the desktop composition.
8. **Motion supports feedback:** animation should clarify state changes and guide attention, never delay shopping.

## 1.4 What should be retained and what should be improved

| Reference characteristic | Treatment |
|---|---|
| Warm beige hero panel | Retain; tune contrast and image balance |
| Bold uppercase hero headline | Retain; use controlled line lengths |
| Model photograph on right | Retain as a flexible desktop composition |
| Search bar and category chips | Retain; make keyboard and mobile use excellent |
| Trust panel and benefits card | Retain the reassurance, but avoid obscuring the hero image |
| Four-card product row | Retain on wide screens; use responsive grid/carousel behaviour |
| Four category tiles | Retain; add clear full-card navigation |
| Newsletter strip | Retain; make consent and validation clear |
| Dense footer columns | Retain desktop structure; collapse into accessible accordions on mobile |
| Floating/overlapping cards | Use sparingly; avoid overlap on small screens |

---

# 2. Color system

## 2.1 Palette status

The screenshot visibly suggests warm ivory, beige, charcoal/black, white, muted grey and small gold accents. The HEX values below are **estimated design tokens** sampled by visual judgement from the screenshot's appearance; they are not exact pixel-sampled source values.

## 2.2 Core palette

| Token | HEX estimate | Intended use |
|---|---:|---|
| `color-ink` | `#171613` | Primary text, primary buttons, icons |
| `color-ink-soft` | `#34322D` | Secondary headings and strong body text |
| `color-paper` | `#FCFBF8` | Main page background |
| `color-white` | `#FFFFFF` | Cards, fields and elevated surfaces |
| `color-sand-50` | `#F7F4ED` | Subtle warm surface |
| `color-sand-100` | `#EFE9DD` | Hero and warm panels |
| `color-sand-200` | `#E4DCCF` | Borders and category surfaces |
| `color-stone-500` | `#8A857C` | Secondary text and muted icons |
| `color-stone-700` | `#5F5A52` | Supporting text |
| `color-line` | `#E8E4DC` | Dividers and subtle borders |
| `color-gold` | `#D99A24` | Star ratings and tiny rating accents |
| `color-success` | `#347A55` | In-stock/success states |
| `color-warning` | `#A86B18` | Low-stock or caution states |
| `color-danger` | `#B83C35` | Errors, destructive actions |
| `color-focus` | `#356FC5` | Visible keyboard focus indicator |

## 2.3 Semantic colour roles

- **Primary action:** near-black background with white text.
- **Secondary action:** white or transparent background with ink border/text.
- **Quiet action:** text-only or icon-only, with clear hover/focus treatment.
- **Hero surface:** warm sand, not a saturated gradient.
- **Main canvas:** paper/near-white.
- **Product cards:** white or paper, separated by a subtle line or low-contrast shadow.
- **Ratings:** gold stars with a readable numeric rating and review count.
- **Status:** use semantic success, warning and danger colours only when needed.

## 2.4 Contrast guidance

The screenshot uses dark text against pale surfaces. Preserve that contrast. Do not use pale grey for essential product names, prices, labels or form instructions. All normal text should meet WCAG AA contrast (at least 4.5:1); large text and meaningful UI graphics should meet applicable 3:1 contrast requirements.

Do not rely on colour alone to communicate sale, stock, errors or selection. Pair colour with text, icons or shape/state changes.

## 2.5 Colour proportions (recommended)

Estimated visual balance:

- 65–75% paper, white and warm neutral backgrounds.
- 15–20% ink and dark text/action surfaces.
- 8–12% imagery and photographic colour.
- 1–3% accent colours such as gold or semantic status.

These are composition guidelines, not strict measured ratios.

---

# 3. Typography system

## 3.1 Typeface direction

The screenshot uses a heavy geometric-looking sans-serif for headings and a compact, clean sans-serif for supporting text. The exact typeface cannot be identified reliably from the image.

**Recommended pairing:**

- **Primary family:** `Manrope` — headings, navigation, product names, prices and UI labels.
- **Fallback:** system sans-serif stack.
- **Optional editorial alternative:** `Plus Jakarta Sans` for a slightly softer, contemporary character.

Use one family throughout the interface where possible. A single well-managed family with multiple weights will improve consistency and reduce asset loading.

## 3.2 Type scale (estimated)

| Token | Desktop estimate | Mobile estimate | Weight | Usage |
|---|---:|---:|---:|---|
| Display XL | 56–64 px | 38–44 px | 800 | Hero headline |
| Display L | 44–52 px | 34–38 px | 800 | Campaign headings |
| H1 | 40–44 px | 32 px | 800 | Page title |
| H2 | 30–34 px | 26–28 px | 800 | Section title |
| H3 | 20–22 px | 19–21 px | 700 | Card/section title |
| Body L | 17–18 px | 16–17 px | 400–500 | Hero paragraph |
| Body | 14–16 px | 14–16 px | 400 | General copy |
| Small | 12–13 px | 12–13 px | 400–500 | Metadata |
| Eyebrow | 10–12 px | 10–11 px | 700 | Badges and labels |
| Price | 17–19 px | 16–18 px | 700–800 | Product price |

## 3.3 Typography behaviour

- Hero heading: uppercase, very bold, tight leading (approximately 0.92–1.02 line-height).
- Section headings: uppercase or title case; use uppercase consistently if matching the reference.
- Body text: sentence case, comfortable line-height around 1.45–1.6.
- Product names: medium/bold, preferably one or two lines.
- Category and product metadata: muted but readable.
- Prices: high contrast and visually prominent.
- Navigation: compact, medium weight, uppercase or small title case.
- Buttons: medium/bold, short action labels.

Avoid excessive letter spacing on large headlines. Use slight positive tracking for tiny uppercase labels only.

---

# 4. Spacing, sizing and layout system

All values in this section are **recommended estimates**. The screenshot does not expose the original grid or CSS.

## 4.1 Spacing scale

Use a consistent 4 px base scale:

| Token | Value |
|---|---:|
| `space-1` | 4 px |
| `space-2` | 8 px |
| `space-3` | 12 px |
| `space-4` | 16 px |
| `space-5` | 20 px |
| `space-6` | 24 px |
| `space-8` | 32 px |
| `space-10` | 40 px |
| `space-12` | 48 px |
| `space-16` | 64 px |
| `space-20` | 80 px |
| `space-24` | 96 px |

## 4.2 Page container

- Maximum content width: **approximately 1440 px**.
- Wide desktop side gutters: 40–56 px.
- Standard desktop side gutters: 32–40 px.
- Tablet side gutters: 24–32 px.
- Mobile side gutters: 16–20 px.
- Section vertical spacing: 48–72 px desktop; 32–48 px mobile.
- Align hero, product, collection, newsletter and footer content to one consistent outer container.

The reference screenshot has a narrow-looking white outer margin around the hero and consistent alignment across lower sections. Recreate this rhythm rather than allowing each section to use unrelated gutters.

## 4.3 Grid

- Desktop product grid: 4 columns at wide viewport widths.
- Medium desktop/tablet landscape: 3 columns.
- Tablet portrait: 2 columns.
- Mobile: 2 columns where product imagery and text remain legible; use 1 column only for special editorial/product feature layouts.
- Collection grid: 4 columns desktop, 2 columns tablet/mobile.
- Use consistent column gaps of approximately 12–20 px depending on viewport.
- Product cards should align to a shared baseline where possible.

## 4.4 Radius system

| Token | Estimate | Usage |
|---|---:|---|
| `radius-xs` | 6 px | Small tags and compact controls |
| `radius-sm` | 10 px | Inputs and small cards |
| `radius-md` | 14 px | Product cards |
| `radius-lg` | 20 px | Collection cards and panels |
| `radius-xl` | 28 px | Hero panel |
| `radius-pill` | 999 px | Search, chips, buttons and circular controls |

The reference visibly uses strongly rounded hero corners, pill controls and softly rounded product/collection cards.

## 4.5 Alignment rules

- Use a consistent left edge for section titles and card grids.
- Keep heading and supporting copy grouped closely.
- Align prices and cart controls within product cards.
- Avoid uneven card heights caused by inconsistent text wrapping.
- Keep image crops consistent within each product row.
- Do not overlap floating cards with important product/model details.

---

# 5. Page structure and section specifications

## 5.1 Homepage sequence

Recommended desktop order:

1. Optional announcement bar (not clearly visible in the reference; proposed only if there is a meaningful promotion).
2. Header/navigation.
3. Hero panel.
4. Popular models / bestsellers.
5. Collections and benefits.
6. Newsletter subscription strip.
7. Footer.
8. Legal/copyright row.

This sequence follows the visible reference and creates a clear path from brand proposition to product discovery, category browsing and retention.

## 5.2 Hero section

**Visible reference:** large warm beige rounded panel; headline and copy on the left; lifestyle model photograph on the right; search and category chips below the copy; trust panel at lower-left; round brand seal and benefits panel on the right.

**Recommended desktop composition:**

- Full-width panel within page container.
- Warm sand background.
- Approximate panel radius: 24–30 px.
- Two-column composition, roughly 52% content / 48% image, adjusted to the actual asset.
- Content column vertically centred with generous internal padding.
- Large uppercase headline limited to 3 lines at most.
- Supporting paragraph width around 380–460 px.
- Search field below copy.
- Category chips beneath search.
- Trust/social proof near the lower-left.
- Lifestyle image should be high resolution, with the subject's face and footwear unobstructed.
- Benefits panel may float at lower-right on large screens only.
- Circular brand seal may sit in available negative space, never over a face or product.

**Hero copy pattern:**

- Headline: category-specific, concise and benefit-led.
- Supporting text: one or two short sentences.
- Search placeholder: “Search by model, brand, category…”
- Category shortcuts: use actual store categories, not arbitrary decorative chips.

**Responsive adaptation:**

- Tablet: reduce headline size and simplify floating elements.
- Mobile: stack text and image; keep the headline and search near the top; move benefits into a compact trust row or separate benefits strip; remove decorative seal if space is tight.
- Mobile hero image must not push the primary search or category discovery too far below the fold.

## 5.3 Popular Models / Bestsellers

**Visible reference:** section heading and small description at left; circular previous/next controls at right; four product cards across.

**Recommended structure:**

- Section title: “Popular Models” or “Bestsellers”.
- Supporting line: short explanation of why products are featured.
- Carousel controls visible on desktop when content overflows.
- Product card grid/carousel with four visible cards on wide screens.
- Use a clear image area with consistent product scale and neutral background.
- Product image should be the dominant visual within the card.
- Badge at top-left: “Bestseller”, “New”, “Sale” or a meaningful stock status.
- Wishlist control at top-right.
- Product name, category/short descriptor, price and add-to-cart action beneath image.
- Do not make the entire card look like a collection of unrelated outlined controls.

**Product card content hierarchy:**

1. Product image.
2. Status badge and wishlist action.
3. Product name.
4. Product type/category.
5. Price (and sale/original price where relevant).
6. Add-to-cart action.

## 5.4 Collections and Benefits

**Visible reference:** four cards in one row, each with an image, circular category icon overlapping the image edge, category title, short copy and “View →” link.

**Recommended design:**

- Four columns on wide desktop.
- Two columns on tablet and mobile.
- Large landscape image at the top of each card.
- Rounded image corners.
- Small circular icon badge may overlap the lower image edge, but must not obscure important content.
- Category title in uppercase or strong title case.
- Description limited to two or three lines.
- Clear “Explore” or “View collection” link.
- Entire card can be clickable, with a visible focus state and an accessible link name.

Potential categories for a sports footwear store:

- Running
- Basketball
- Training
- Lifestyle

If the actual catalogue differs, derive these categories from real inventory.

## 5.5 Newsletter strip

**Visible reference:** horizontal warm neutral panel, envelope icon, heading and supporting copy on left, email field and dark Subscribe button on right.

**Recommended behaviour:**

- Explain the benefit of subscribing; avoid vague “stay updated” copy alone.
- Use a properly labelled email input.
- Validate email format and display clear inline error/success messages.
- Do not imply a discount unless the offer is real.
- Include privacy/consent wording where legally required.
- On mobile, stack copy, input and button vertically.
- Do not make the entire strip a form without a visible label and submit action.

## 5.6 Footer

**Visible reference:** brand block and social links at left; four link columns; support phone/email; bottom legal row.

**Recommended desktop structure:**

- Brand mark and short brand description.
- Social links with accessible names.
- Customer links: Catalog, Brands, New Arrivals, Deals, Shipping & Payment, Returns.
- Company links: About, Stores, Careers, Press, Partners, Contact.
- Help links: FAQ, Size Guide, How to Choose, Track Order, Returns & Exchanges.
- Support details: verified phone/email and business hours.
- Bottom row: copyright, Privacy Policy, Terms, Cookie Settings.

**Important:** Never ship placeholder contact information as if it were real. Use verified brand contact details or remove that row until available.

On mobile, stack the brand and support details, then use collapsible link groups with clear expand/collapse controls.

---

# 6. Header and navigation

## 6.1 Desktop header

**Visible reference:** brand logo at far left; compact horizontal navigation in the centre; login and cart pill actions at right.

Recommended dimensions (estimates):

- Header height: 64–80 px.
- Logo width: approximately 100–140 px depending on mark and wordmark.
- Navigation gap: 20–28 px.
- Utility button height: 38–44 px.
- Cart button: dark filled pill with icon, label and item count.
- Header background: transparent over the hero or page paper surface; choose one behaviour and keep it consistent.

## 6.2 Navigation items

Reference items:

- Catalog
- Brands
- New Arrivals
- Deals
- About Us
- Shipping & Payment

Recommended additions only if needed:

- Search
- Wishlist
- Account
- Cart

Avoid crowding the main navigation. Move secondary help links into the footer or utility menu.

## 6.3 Navigation interactions (inferred/proposed)

- Active page/category state.
- Hover and keyboard focus underline or subtle contrast change.
- Catalog/Brands may open a dropdown or mega menu if catalogue complexity requires it.
- Dropdown should open on click/tap as well as hover; hover alone is not sufficient.
- Close on Escape and outside click.
- Maintain logical focus when opening and closing.
- Cart count updates immediately after successful add/remove actions.
- Account action opens sign-in/account entry point.

## 6.4 Sticky behaviour

Recommended, not visible in the screenshot:

- Header may become sticky after the hero begins to leave the viewport.
- If sticky, use a compact solid paper background and subtle bottom border.
- Avoid a large sticky header that consumes mobile screen space.
- Respect reduced-motion settings when transitioning header state.

## 6.5 Mobile header

- Left: logo.
- Right: search shortcut (optional), cart icon with count, menu button.
- Use a slide-in drawer or full-height navigation sheet.
- Menu should include clear category groups and account/help links.
- Keep cart reachable without opening the menu.
- Provide visible close button and Escape support on keyboard devices.

---

# 7. Search, category discovery and filters

## 7.1 Search field

The reference shows a long pill-shaped search bar with placeholder text and a circular dark search button.

Recommended specification:

- Desktop width: approximately 420–560 px, constrained by hero content.
- Height: 48–54 px.
- White surface, pill radius.
- Search icon in a high-contrast circular action at the right.
- Placeholder: “Search by model, brand or category…”
- Visible label for screen readers; placeholder is not a substitute for a label.
- Enter key submits.
- Search button has a descriptive accessible name.

## 7.2 Search behaviour (proposed)

- Autocomplete suggestions for products, brands and categories.
- Recent searches, where privacy policy permits.
- Empty-state suggestions for no results.
- Loading state while results are fetched.
- Keyboard navigation through suggestions.
- Clear query control.
- Search results page should retain the query and show result count.

## 7.3 Category chips

- Pill-shaped buttons/links with pale neutral background.
- Compact padding; recommended 10–14 px horizontal and 7–10 px vertical.
- Selected state uses ink background and white text, or a clearly distinct border/fill.
- Chips navigate to collection pages; they should not be decorative text.
- On mobile, use a horizontally scrollable row with visible clipping cue and accessible touch scrolling.

## 7.4 Product listing filters

Not visible in the screenshot; recommended for a complete store:

- Size.
- Brand.
- Sport/activity.
- Gender/fit where applicable.
- Price range.
- Colour.
- Availability.
- Sort by featured, newest, price and popularity.

Desktop filters may appear as a sidebar or compact filter toolbar. Mobile filters should open in a bottom sheet or full-screen panel with Apply and Clear actions. Preserve selected filter state when users return from a product page.

---

# 8. Product card and product display system

## 8.1 Product card visual specification

- Surface: white or near-white.
- Border: 1 px subtle warm grey; optional extremely soft shadow.
- Radius: approximately 12–16 px.
- Image region: consistent aspect ratio, recommended 4:3 or 1:1 depending on supplied photography.
- Image fit: contain for isolated shoe/product cutouts; cover for lifestyle photography.
- Internal padding: approximately 10–14 px.
- Product image should be centred with consistent visual scale and enough whitespace.
- Badge: small rounded neutral capsule at top-left.
- Wishlist: small icon button at top-right with accessible label.
- Product title: 14–15 px estimated, medium/bold.
- Category descriptor: 12–13 px, muted but readable.
- Price: 16–18 px, bold.
- Add-to-cart: compact circular or pill action; ensure it has an adequate touch target.

## 8.2 Product imagery

- Use genuine, high-resolution product imagery.
- Keep camera angle, scale, lighting and background consistent across a product collection.
- Use transparent/clean product cutouts where appropriate.
- Use alternate views for product detail pages.
- Avoid stretching or cropping footwear silhouettes.
- For product cutouts, use `object-fit: contain`.
- For lifestyle collection cards, use `object-fit: cover` with intentional focal positioning.
- Provide meaningful alt text (e.g. “White running shoe, side view”) rather than keyword stuffing.

## 8.3 Product card states

Document and design these states:

- Default.
- Hover.
- Keyboard focus.
- Wishlist selected.
- Add-to-cart loading.
- Added-to-cart confirmation.
- Out of stock.
- Low stock (only when accurate).
- Sale/discount.
- Image unavailable/error fallback.

## 8.4 Product detail page (required extension)

The screenshot does not show a product detail page. The following is a recommended extension of the same visual system.

Desktop:

- Two-column layout: image gallery on left, product information on right.
- Large primary image with thumbnails or a thumbnail rail.
- Product name, rating/review count, price, colour/size selection, stock/delivery details and add-to-cart.
- Size guide close to size selection.
- Product description and specifications below the primary purchase area.
- Reviews and related products further down.
- Sticky purchase summary only if it does not obstruct content.

Mobile:

- Full-width swipeable gallery.
- Product name, rating and price immediately below.
- Size/variant selection with large touch targets.
- Sticky bottom purchase bar may be used, but must not obscure content or accessibility controls.
- Keep delivery, returns and size guide information easy to find.

---

# 9. Buttons, badges, icons and UI components

## 9.1 Button hierarchy

**Primary button**
- Near-black fill.
- White text.
- Pill or 10–14 px radius depending on component.
- Medium/bold label.
- Used for Add to Cart, Checkout, Subscribe and primary form submission.

**Secondary button**
- White/transparent fill.
- Ink text and subtle ink/stone border.
- Used for secondary navigation or alternate actions.

**Tertiary/text action**
- No prominent container.
- Underline or colour shift on hover/focus.
- Used for “View collection”, “Learn more” and supporting actions.

## 9.2 Button sizing (estimates)

- Standard height: 44–48 px.
- Compact height: 36–40 px.
- Large CTA: 50–54 px.
- Horizontal padding: 16–24 px.
- Icon-only controls: visible 40–44 px hit area minimum; aim for 44 × 44 px or larger on touch interfaces.

## 9.3 Badges

Reference badges include “BESTSELLER” and “NEW”.

Recommended badge styles:

- Warm pale capsule with dark text.
- Compact uppercase label.
- 10–11 px text, medium/bold.
- Small horizontal padding.
- Use only meaningful labels.
- Avoid stacking several badges on one product.

Status labels must be truthful and driven by product data.

## 9.4 Icons

Use one consistent icon family, preferably a clean outline set such as Lucide or an equivalent. Keep stroke width and visual weight consistent.

Likely icons:

- Search.
- User/account.
- Shopping cart/bag.
- Heart/wishlist.
- Arrow left/right.
- Shield/authenticity.
- Truck/delivery.
- Return/refresh.
- Envelope.
- Social media.
- Category/activity icons.

Icon-only controls require accessible names and visible focus states. Do not use emoji as production interface icons.

## 9.5 Inputs and form controls

- Warm-white or white fill.
- Subtle border.
- Dark text and readable placeholder.
- Clear focus ring.
- Error text adjacent to the field.
- Label remains visible when the field is filled.
- Disabled/loading states must be visually distinct.
- Avoid using placeholder text as the only label.

---

# 10. Backgrounds, gradients, shadows, glass effects and depth

## 10.1 Background treatment

The screenshot is predominantly warm and matte. It does not visibly depend on strong gradients or neon effects.

Recommended:

- Main canvas: `#FCFBF8` (estimated).
- Hero: `#EFE9DD` (estimated).
- Product cards: `#FFFFFF`.
- Newsletter: `#F2EEE6` (estimated).
- Use photography as the main source of colour variation.

## 10.2 Shadows

Use shadows sparingly. Suggested values (proposed, not measured):

- Subtle card elevation: `0 2px 10px rgba(23, 22, 19, 0.04)`.
- Floating panel: `0 8px 28px rgba(23, 22, 19, 0.10)`.
- Focus is communicated with a focus ring, not shadow alone.

Borders may be sufficient for product cards; do not combine a strong border and heavy shadow.

## 10.3 Glassmorphism and blur

No strong glassmorphism is clearly visible in the reference. The benefits panel appears as a pale, opaque rounded card, not a clearly translucent glass panel.

Recommendation:

- Prefer opaque white/sand panels for readability.
- If blur is used over imagery, keep it subtle and ensure text contrast.
- Do not apply glass effects to every card.
- Avoid glow effects; they conflict with the restrained athletic-premium aesthetic.

## 10.4 Depth hierarchy

Use only three broad elevation levels:

1. Base: page and section surfaces.
2. Card: product and collection surfaces, subtle border.
3. Floating: hero benefits panel, menus, cart drawer and dialogs.

This creates a consistent interface depth model.

---

# 11. Animation and interaction specifications

## 11.1 Evidence boundary

The screenshot is static. It does not prove any animation, transition, hover behaviour, carousel mechanics or scroll effects. Every interaction below is a **proposed behaviour** designed to complement the visible aesthetic.

## 11.2 Motion principles

- Motion should be quick, purposeful and calm.
- Avoid large bouncy effects.
- Use consistent easing.
- Keep essential information visible without waiting for animation.
- Do not animate layout in a way that causes content jumps.
- Respect `prefers-reduced-motion`.
- Avoid scroll hijacking and forced horizontal page movement.

## 11.3 Suggested motion tokens

| Token | Recommended value | Use |
|---|---:|---|
| `motion-fast` | 120–160 ms | Icon/button feedback |
| `motion-standard` | 180–240 ms | Hover, chip and card transitions |
| `motion-panel` | 240–320 ms | Dropdowns and cart drawer |
| `motion-reveal` | 350–550 ms | Subtle section entrance |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | General UI |
| `ease-emphasized` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Image and panel movement |

These are recommendations, not measured values from the screenshot.

## 11.4 Proposed interactions

### Header
- Navigation hover/focus: subtle underline or text colour shift.
- Dropdown: fade/slide by a few pixels.
- Sticky header: compact background/border transition.
- Menu button: clear open/close state.

### Hero
- Search focus: border/focus ring appears.
- Category chip hover: slight background contrast change.
- Hero image: no continuous movement; optional very subtle entrance reveal.
- Benefits panel: static by default; do not float or bob continuously.

### Product cards
- Image hover: slight scale up (approximately 1.02–1.04) or alternate image.
- Card hover: subtle border/shadow change.
- Wishlist: icon fill/outline state change with confirmation.
- Add-to-cart: button loading state, then success feedback and cart count update.
- Do not shift the card dimensions on hover.

### Product carousel
- Arrow controls move by a predictable number of cards.
- Disable or visually mute arrows at the ends when not looping.
- Support touch swipe and keyboard access.
- Avoid autoplay for product carousels.

### Cart
- Drawer slides in from the right on desktop, or opens as a suitable full-screen/bottom sheet on mobile.
- Backdrop dims the page.
- Escape closes the drawer.
- Focus is trapped inside a modal drawer and restored to the trigger when closed.
- Quantity and remove actions update totals clearly.

### Collection cards
- Image may scale slightly on hover.
- “View” arrow may translate a few pixels.
- Entire card has a consistent hover/focus response.

### Newsletter
- Field focus and validation states are immediate.
- Success feedback appears inline; do not rely on a transient toast alone.

## 11.5 Motion reduced mode

When reduced motion is requested by the operating system:

- Remove parallax and large reveal movement.
- Replace sliding panels with minimal opacity/state changes where appropriate.
- Keep all functionality intact.
- Avoid smooth scrolling if it causes discomfort.

---

# 12. Responsive design rules and breakpoints

The supplied screenshot does not show responsive states. The following breakpoints are **recommended implementation targets**, not observed source breakpoints.

| Name | Width | Recommended layout |
|---|---:|---|
| Small mobile | ≤ 375 px | Compact single-column sections; two-column product grid only if legible |
| Mobile | 376–767 px | Stacked hero, compact header, two-column product grid |
| Tablet | 768–1023 px | Reduced hero split or stacked hero; 2–3 product columns |
| Desktop | 1024–1439 px | Full navigation, split hero, 3–4 product columns |
| Wide desktop | ≥ 1440 px | Max-width container; 4 product columns; generous whitespace |

Use fluid sizing between breakpoints rather than abrupt changes wherever practical.

## 12.1 Tablet behaviour

- Header navigation may reduce to fewer visible items plus a menu.
- Hero may use a 50/50 split if image and headline remain balanced; otherwise stack.
- Benefits panel should become an inline row or move below the hero.
- Product grid: two or three columns depending on available width.
- Collection cards: two columns.
- Footer: two-column layout.

## 12.2 Mobile behaviour

- Header: logo, cart and menu; search can be an icon that opens a full-width search field.
- Hero: headline, supporting text, search, chips and image arranged in a deliberate vertical order.
- Do not position text over a busy photograph unless contrast is guaranteed.
- Move trust and benefits into compact content blocks below or within the hero.
- Product cards: two columns with consistent image ratio and readable prices.
- Product carousel: touch-scroll with snap points if used.
- Category cards: two columns, with legible copy.
- Newsletter: stacked form.
- Footer: accordion link groups or clearly separated stacked sections.
- Buttons and touch targets: at least 44 × 44 CSS px where practical.
- Avoid horizontal page overflow.
- Keep important purchase actions reachable with one hand.

## 12.3 Responsive content priorities

At narrow widths, prioritise:

1. Brand and navigation access.
2. Main product/category proposition.
3. Search.
4. Product discovery.
5. Price and purchase action.
6. Delivery/returns reassurance.
7. Supporting brand content.

Decorative seals, secondary badges and nonessential floating panels may be removed or relocated.

---

# 13. Image and asset guidelines

## 13.1 Photography style

The reference combines two image types:

- Lifestyle photography featuring an athletic person in a neutral environment.
- Isolated product cutouts of individual sneakers.
- Activity photography for running, basketball, training and lifestyle collection cards.

Recommended art direction:

- Premium, natural, editorial lighting.
- Warm neutral backgrounds for hero and isolated product imagery.
- Athletic but authentic poses.
- Clear footwear visibility.
- Diverse people and activities.
- Consistent colour grading across the site.
- Avoid overprocessed HDR, excessive saturation or generic stock-photo appearance.

## 13.2 Hero image

- Wide, high-resolution asset with sufficient negative space for text.
- Subject positioned to the right for the desktop split composition.
- Product/footwear should remain visible.
- Ensure image crop works at tablet and mobile sizes.
- Prefer a separately art-directed mobile crop if the desktop crop cannot preserve subject and context.

## 13.3 Product images

- Use consistent image dimensions and camera angles.
- Product cutouts should have transparent or consistent neutral backgrounds.
- Avoid mixed image resolutions.
- Provide multiple angles on product detail pages.
- Use responsive image sizes and modern formats such as AVIF/WebP where supported.
- Lazy-load below-the-fold imagery.
- Do not lazy-load the primary hero image if it is the page's main visual/LCP element.

## 13.4 Collection images

- Landscape crop, recommended ratio around 4:3 or 16:9.
- Keep subject placement consistent across the four cards.
- Category imagery must represent the destination collection.
- Use focal positioning to avoid cutting off athletes or products.

## 13.5 Logo and icon assets

- Use a clean vector logo (SVG) where available.
- Do not recreate the logo from a screenshot if original brand artwork exists.
- Prepare light/dark logo variants only if required by actual backgrounds.
- Use one icon family throughout.
- Provide favicon and social preview artwork.

## 13.6 Asset naming and organisation

Suggested folders:

- `brand/` — logo, favicon, wordmark.
- `hero/` — desktop and mobile hero imagery.
- `products/` — product photography.
- `collections/` — category/lifestyle imagery.
- `icons/` — custom brand icons if any.
- `social/` — social and campaign assets.

Use descriptive, stable filenames based on product IDs or category names. Avoid filenames such as `image-final-final-2`.

---

# 14. Component design specifications

This section defines the reusable UI inventory. Exact implementation details are left to the frontend architecture, but visual states should remain consistent.

| Component | Variants / states | Key requirements |
|---|---|---|
| Site header | Default, sticky, mobile | Consistent alignment, accessible navigation |
| Brand logo | Dark/light if needed | Correct proportions; never distort |
| Announcement bar | Default, dismissible | Only when relevant |
| Main navigation | Default, active, hover, focus | Keyboard and touch accessible |
| Mega menu/dropdown | Closed, open, focused | Click/tap and keyboard support |
| Account action | Default, loading | Clear sign-in destination |
| Cart action | Empty, count, loading | Count updates accurately |
| Search field | Idle, focused, loading, results, empty | Label, keyboard support, clear action |
| Category chip | Default, active, hover, focus | Clear selected/navigation state |
| Hero panel | Desktop, tablet, mobile | Responsive image/content balance |
| Trust panel | Default | Accurate claims and readable content |
| Benefit item | Default | Icon, title and concise description |
| Section heading | Standard, with description | Consistent hierarchy |
| Product card | Default, hover, focus, sale, unavailable | Consistent image scale and card rhythm |
| Product badge | New, bestseller, sale | Truthful and restrained |
| Wishlist button | Off, on, loading | Accessible state label |
| Add-to-cart button | Default, loading, success, disabled | Clear feedback |
| Product carousel | Start, middle, end | Buttons, touch and keyboard |
| Collection card | Default, hover, focus | Full-card link with clear destination |
| Newsletter form | Idle, invalid, loading, success | Label, validation and consent |
| Footer link group | Expanded/collapsed on mobile | Keyboard-accessible disclosure |
| Toast/notice | Success, error, info | Non-blocking, announced accessibly |
| Dialog/drawer | Open, closed | Focus management and Escape support |
| Filter panel | Closed, open, selected | Preserve applied filter state |
| Pagination/load more | Default, loading, disabled | Clear result progression |

## 14.1 Component consistency rules

- Components with the same purpose must share dimensions and states.
- Primary buttons must look and behave the same across the site.
- Product cards must not have different image treatments without a deliberate reason.
- Icon buttons must have consistent hit areas.
- Use shared tokens for colour, radius, spacing and typography.
- Avoid one-off visual styles unless they express a real brand feature.

---

# 15. Accessibility and usability guidelines

Accessibility is part of the design, not a final polish task.

## 15.1 Visual accessibility

- Meet WCAG 2.2 AA contrast targets where applicable.
- Do not encode information by colour alone.
- Use readable font sizes and comfortable line lengths.
- Avoid text embedded in images for essential content.
- Ensure focus indicators are visible on all interactive elements.
- Do not hide important text on hover only.

## 15.2 Keyboard accessibility

- All navigation, menus, product actions, filters, forms and dialogs must be keyboard operable.
- Maintain logical tab order.
- Support Escape to close menus and dialogs.
- Use visible focus states.
- Do not create keyboard traps except intentional modal focus containment, with a reliable way to close.

## 15.3 Screen reader support

- Use semantic headings in a logical hierarchy.
- Provide labels for inputs.
- Give icon-only buttons accessible names.
- Announce cart updates and form results politely.
- Provide useful alt text for informative imagery.
- Use empty alt text for purely decorative imagery.
- Identify required fields and validation errors in text.

## 15.4 Shopping usability

- Show total price and currency clearly.
- Explain shipping costs and return policy before checkout completion.
- Make size selection and size guidance easy to find.
- Preserve cart contents when navigating.
- Provide clear empty-cart and no-search-results states.
- Do not use misleading scarcity, fake review counts or unverified trust claims.
- Make sale prices and original prices unambiguous.
- Provide an understandable checkout progress pattern.

## 15.5 Performance and comfort

- Avoid large motion that causes discomfort.
- Respect reduced-motion preference.
- Keep the primary action responsive.
- Prevent layout shifts as images load by reserving image dimensions.
- Do not let decorative effects block or delay interaction.

---

# 16. Frontend implementation recommendations

This section contains design-system and implementation guidance, not website source code.

## 16.1 Design tokens first

Create a central token layer for:

- Colours and semantic roles.
- Font families, sizes, weights and line heights.
- Spacing scale.
- Container widths and gutters.
- Border radii.
- Borders and shadows.
- Motion durations and easing.
- Breakpoints.
- Layering/z-index conventions.

Avoid scattering raw values across individual components.

## 16.2 Component-driven structure

Build reusable visual components around the inventory in Section 14. The header, product card, buttons, chips, search, category card, newsletter form and footer should each have consistent variants and interaction states.

## 16.3 Responsive strategy

- Use fluid layouts and CSS grid/flex patterns.
- Prefer content-driven breakpoints.
- Avoid fixed widths for text and cards where possible.
- Reserve image aspect ratios to prevent layout shift.
- Validate the design at small, medium and wide viewport sizes.
- Test touch, keyboard and pointer interaction.

## 16.4 Image performance

- Use modern image formats where practical.
- Supply responsive image sources.
- Set explicit dimensions or aspect ratios.
- Lazy-load below-the-fold imagery.
- Prioritise the hero image.
- Compress without visibly degrading product detail.

## 16.5 State design

For every interactive component, define:

- Default.
- Hover (pointer).
- Focus-visible (keyboard).
- Active/pressed.
- Loading.
- Success.
- Error.
- Disabled.
- Empty state, where relevant.

Do not design only the ideal state shown in the reference screenshot.

## 16.6 Suggested frontend quality principles

- Semantic HTML and accessible controls.
- Clear separation of visual components and commerce logic.
- Predictable route and navigation behaviour.
- Reusable product and collection data models.
- Consistent error and loading patterns.
- No fake interactions or placeholder links in the finished store.
- Avoid adding a library solely for an effect that can be achieved with simpler native transitions.
- Use advanced animation only where it has a clear purpose.

---

# 17. Design quality checklist

Use this checklist before approving the visual system and again before considering the UI complete.

## Brand and visual identity

- [ ] The store feels like a specialist sports footwear brand.
- [ ] Warm neutrals, dark typography and restrained accents are consistent.
- [ ] Headings and body text have a clear hierarchy.
- [ ] Photography feels cohesive and premium.
- [ ] The logo is crisp and correctly proportioned.
- [ ] The page does not look like a generic marketplace template.

## Layout and hierarchy

- [ ] Hero message is immediately understandable.
- [ ] Search is easy to locate.
- [ ] Category shortcuts are meaningful.
- [ ] Product cards align consistently.
- [ ] Section spacing follows a repeatable rhythm.
- [ ] No important content is hidden behind floating elements.
- [ ] Footer links are grouped logically.

## Commerce usability

- [ ] Product name, image and price are easy to scan.
- [ ] Product details include variants and size guidance.
- [ ] Wishlist state is clear.
- [ ] Add-to-cart gives immediate feedback.
- [ ] Cart quantity and totals update correctly.
- [ ] Filters and sorting are understandable.
- [ ] Checkout is clear and distraction-free.
- [ ] Delivery, authenticity and returns claims are accurate.

## Interaction and motion

- [ ] Hover and focus states are defined.
- [ ] Menus work with keyboard and touch.
- [ ] Carousel controls work and have disabled states.
- [ ] Cart drawer has correct focus management.
- [ ] Motion is subtle and consistent.
- [ ] Reduced-motion preferences are respected.
- [ ] No animation delays essential actions.

## Responsive quality

- [ ] Desktop layout feels balanced.
- [ ] Tablet layout avoids cramped navigation.
- [ ] Mobile hero is composed intentionally.
- [ ] Product cards remain readable.
- [ ] Filters work on touch devices.
- [ ] Newsletter and footer stack cleanly.
- [ ] No horizontal overflow.
- [ ] Touch targets are sufficiently large.

## Accessibility and performance

- [ ] Text and controls have sufficient contrast.
- [ ] All inputs have labels.
- [ ] Images have appropriate alt text.
- [ ] Keyboard focus is visible.
- [ ] Dialogs and drawers are accessible.
- [ ] Images reserve their layout space.
- [ ] Hero image is prioritised.
- [ ] Below-the-fold images are efficiently loaded.

---

# 18. Implementation priorities

Prioritise the design in layers. Do not begin with decorative animation before the core shopping experience is coherent.

| Priority | Workstream | Outcome |
|---|---|---|
| P0 | Brand tokens and typography | Consistent visual foundation |
| P0 | Header and navigation | Clear access to store categories and account/cart |
| P0 | Hero and search | Immediate brand proposition and product discovery |
| P0 | Product cards and product listing | Usable catalogue experience |
| P0 | Product detail and variants | Purchase decision support |
| P0 | Cart and checkout | Complete shopping journey |
| P1 | Collection cards and category pages | Stronger browsing and merchandising |
| P1 | Responsive/mobile layouts | Reliable mobile shopping |
| P1 | Accessibility and component states | Inclusive, robust interface |
| P1 | Trust, delivery and returns content | Confidence at purchase points |
| P2 | Newsletter and editorial storytelling | Retention and brand depth |
| P2 | Subtle hover and scroll motion | Premium polish |
| P3 | Advanced 3D or experimental interactions | Optional brand differentiation |

## 18.1 Non-negotiable first release

The first complete design should include:

- Responsive header and navigation.
- Homepage hero and search.
- Category/collection discovery.
- Product listing with filters and sorting.
- Product detail with size/variant selection.
- Wishlist (if included in the business scope).
- Cart and checkout.
- Login/account entry points.
- Order confirmation and essential support/policy pages.
- Accessible mobile behaviour.

Decorative 3D scenes, custom cursors, complex parallax and elaborate page transitions are optional and should never delay a complete, usable shopping journey.

---

# 19. Final design direction summary

## Design name
**Modern Athletic Premium**

## One-sentence description
A warm, editorial sports-footwear storefront that pairs confident oversized typography and lifestyle photography with a clean, product-first shopping experience.

## Visual anchors
- Warm ivory and sand surfaces.
- Near-black typography and primary actions.
- Bold uppercase headings.
- Clean geometric sans-serif typography.
- Rounded hero and product surfaces.
- Crisp isolated shoe photography.
- Athletic lifestyle collection imagery.
- Restrained gold rating accents.
- Subtle borders and soft shadows.

## Experience anchors
- Search and categories near the top.
- Clear product cards and prices.
- Quick access to account and cart.
- Easy collection browsing.
- Authenticity, delivery and returns reassurance.
- Low-friction product selection and checkout.
- Mobile-first interaction patterns.

## Distinctive improvements over the reference
1. More explicit responsive behaviour.
2. Better accessibility and focus states.
3. Search autocomplete and useful empty states.
4. Proper product filters and sorting.
5. Fully specified product detail and checkout experiences.
6. Accurate, accessible cart and wishlist feedback.
7. Less reliance on overlapping floating panels on small screens.
8. Stronger performance and image-loading guidance.
9. Clear state specifications for every interactive component.
10. Real, verifiable trust claims and support information.

---

# 20. Assumptions and items to confirm before implementation

The screenshot establishes a sports-footwear storefront direction, but it does not establish the actual business requirements. Confirm the following before treating this document as final:

- Is the business exclusively sports shoes, or will it sell apparel and accessories too?
- Is this a single-brand store or a multi-brand retailer?
- Which countries, currencies and delivery regions will be supported?
- Which product attributes are required (shoe size, colour, width, gender/fit, sport)?
- Are customer reviews and ratings available?
- Is wishlist functionality required?
- Will the store have discount codes, sales and loyalty benefits?
- Which payment and delivery methods are supported?
- What are the actual returns, exchange and authenticity policies?
- What are the real brand logo, photography and product assets?

Do not publish sample brands, sample prices, customer counts, star ratings, shipping promises, return periods or contact details from the reference as factual store information. Replace all such content with verified business data.

---

**End of DESIGN.md**

**Source note:** All visible-reference observations are based on the user-provided Sneak Connect screenshot. All numeric design tokens and interaction details marked as estimates or recommendations are proposed design specifications created to make the visual direction implementable; they are not extracted from the original website's source code or design files.
