# Tukusanye Design Guidelines

## Design Approach: Reference-Based (Marketplace Platform)

Drawing inspiration from **Upwork, Fiverr, and Thumbtack** with African market sensibility. Focus on trust-building, quick service discovery, and professional presentation.

## Core Design Principles

1. **Trust First**: Visual credibility through verified badges, ratings prominence, and professional photography
2. **Fast Discovery**: Scan-friendly layouts with clear categorization and instant visual hierarchy
3. **Mobile-Optimized**: 70% of users will browse on phones - desktop is secondary

## Typography System

**Primary Font**: Inter (Google Fonts) - clean, professional, excellent at small sizes
**Accent Font**: Poppins (Google Fonts) - friendly, approachable for headings

**Hierarchy**:
- Hero Headlines: Poppins Bold, text-4xl to text-6xl
- Section Titles: Poppins SemiBold, text-2xl to text-3xl
- Card Titles: Inter SemiBold, text-lg to text-xl
- Body Text: Inter Regular, text-base
- Captions/Meta: Inter Medium, text-sm
- Labels: Inter Medium, text-xs uppercase tracking-wide

## Layout System

**Spacing Units**: Tailwind 3, 4, 6, 8, 12, 16 for consistent rhythm

**Container Strategy**:
- Full-width: Search bars, category browsers, dashboards
- Constrained: max-w-7xl for profile grids and job listings
- Narrow: max-w-3xl for forms and single profiles

**Grid Patterns**:
- Technician Cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4
- Featured Listings: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Job Postings: Single column with max-w-4xl

## Component Library

### Navigation
- **Top Bar**: Sticky header with logo left, category dropdown center, auth/profile right
- **Category Pills**: Horizontal scroll on mobile, full grid on desktop with icons (Heroicons)
- **Search Bar**: Prominent, always accessible, includes location + skill filters

### Cards & Listings

**Technician Profile Card**:
- Square profile photo (aspect-square)
- Verification badge overlay (top-right corner)
- Star rating + review count below name
- 2-3 skill tags (pill badges)
- Price range in bold
- Location with pin icon
- "View Profile" button fills card width

**Job Posting Card**:
- Job title (bold, text-lg)
- Budget range highlighted
- Posted time + location
- Brief description (2 lines, truncated)
- Application count indicator
- Category badge

**Review Card**:
- Customer avatar + name
- Star rating inline
- Date posted (text-sm, muted)
- Review text with "Read more" expansion
- Optional review images (grid-cols-3)

### Forms & Inputs

**Standard Form Pattern**:
- Labels above inputs (text-sm font-medium)
- Input fields with border, rounded-lg, p-3
- Helper text below in muted text-xs
- Error states with red border + icon
- Success states with green checkmark

**Multi-Step Forms** (Profile Creation):
- Progress indicator at top
- Each step on separate screen
- "Save & Continue" primary button
- "Back" secondary button

### Filters & Search

**Filter Sidebar** (Desktop):
- Sticky position during scroll
- Category checkboxes with counts
- Price range slider
- Location autocomplete
- Rating filter (star buttons)
- "Clear All" link at bottom

**Mobile Filters**:
- Bottom sheet modal
- Same content as sidebar
- "Apply Filters" sticky button

### Data Display

**Stats/Metrics**:
- Large number (text-3xl font-bold)
- Label below (text-sm uppercase)
- Icon accent (Heroicons outline)
- Arranged in grid-cols-2 md:grid-cols-4

**Rating Display**:
- Filled star icons (yellow-400)
- Average score next to stars
- Total review count in parentheses
- Visual bar chart for rating breakdown (5★ to 1★)

### Admin Dashboard

**Layout**: Sidebar navigation (fixed) + main content area
**Tables**: Striped rows, sticky header, action buttons right-aligned
**Approval Queue**: Card-based with "Approve/Reject" button pair

## Page Structures

### Homepage
1. **Hero Section**: Full-width with gradient overlay, search bar centered, "Find Skilled Technicians Near You" headline
2. **Category Grid**: 8-12 categories with icons, 2-line grid on mobile, 4-6 on desktop
3. **Featured Technicians**: Carousel/grid of top-rated professionals
4. **How It Works**: 3-step process with numbered icons
5. **Recent Job Posts**: 6-card grid showing active opportunities
6. **Social Proof**: Statistics counter (verified technicians, completed jobs, happy customers)
7. **Footer**: Multi-column with quick links, categories, contact info

### Technician Profile Page
- **Profile Header**: Large photo left, name/rating/location right, "Contact" and "Book Now" CTAs
- **About Section**: Bio, experience, certifications
- **Skills & Pricing**: Tags + hourly/fixed rates
- **Portfolio Gallery**: Masonry grid (2-3 columns)
- **Reviews Section**: Filterable list with rating distribution chart
- **Availability Calendar**: Simple week view with available slots

### Search Results
- Filter sidebar (left, 1/4 width)
- Results grid (right, 3/4 width)
- Sort dropdown (top-right)
- Result count + active filters (top)

### Job Posting Board
- Tab navigation: "All Jobs", "My Applications", "Posted by Me"
- Job cards in single column
- "Post a Job" floating action button (bottom-right, mobile)

## Images

**Critical Image Placements**:

1. **Hero Background**: Full-width, professionals at work (diverse trades), with gradient overlay for text legibility
2. **Category Icons**: Illustrative icons representing each trade (wrench for plumber, etc.) - use Heroicons
3. **Technician Profiles**: Square headshots, professional quality
4. **Portfolio Images**: Work samples, before/after shots, project photos
5. **Review Images**: Customer-submitted photos of completed work

**Image Treatment**:
- Profile photos: rounded-full or rounded-xl
- Portfolio: rounded-lg, hover zoom effect
- Hero: object-cover with dark overlay (40% opacity)
- All images lazy-loaded

## Interactions

- Card hover: Subtle lift (shadow-md to shadow-lg), scale-105 transform
- Button states: Built-in components handle this
- Loading states: Skeleton screens for cards, spinner for forms
- Smooth scroll behavior for anchor navigation
- Toast notifications for confirmations/errors (top-right)

## Accessibility

- High contrast ratios (WCAG AA minimum)
- Focus rings on all interactive elements
- ARIA labels for icon buttons
- Screen reader-friendly status messages
- Keyboard navigation throughout