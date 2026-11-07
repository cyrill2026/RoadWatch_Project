# RoadWatch | Final Brand Asset Guide

The three supplied images are retained and adapted for their intended aspect ratios. **Do not stretch square logos into horizontal wordmarks or vice versa.**

## Original artwork — user-supplied

| Source artwork | Original dimensions | Usage in final website |
| --- | --- | --- |
| Glossy Road-Inspired R App Icon.png | 1275 × 1233 | Navigation icon, favicon, home-screen icons, login brand mark, quick navigation |
| Glossy RoadWatch Road Emblem.png | 1254 × 1254 | Editorial emblem, closing Home brand panel, login brand strip, Subscriptions concept illustration |
| RoadWatch Glass App Logo.png | 1672 × 941 | Widescreen brand billboard on Home, narrow logo on all operational workspace banners, login brand strip |

Original assets are in `assets/branding/*-original.png`. Optimized responsive derivatives are in the same folder.

### Sizes generated

- App/browser icon: 16, 32, 48, 64, 96, 180, 192, 256, 512 PNG; 128, 256, 512, 1024 WebP.
- Square emblem: 128, 256, 512, 1024 WebP.
- Horizontal lockup: 480, 900, 1385, 1662 WebP; the 1385 source is a proportion-preserving crop of the supplied banner to emphasize the logo and wordmark.
- Legacy `assets/icons/roadwatch-logo.png`, `roadwatch-logo1.png`, `roadwatch-logo2.png`, and `22.png` are refreshed to match the new brand.

### Design rules

- Use the mark when less than ~80px of height is available.
- Use the square emblem in editorial sections, not as an application status badge.
- Use the wide wordmark on a deep navy or black surface, at intrinsic aspect ratio.
- Keep turquoise for interactive road intelligence, scan feedback, and focus states.
- Use alt text when the image communicates identity on its own; avoid repeated alt text beside an identical text label.

### Icons & manifest

`favicon.ico`, PNG favicons, the Apple Touch icon, and `site.webmanifest` are included. The manifest does not implement offline caching or installation workflows. RoadWatch's operational offline functionality remains part of the separate Flutter app, not this website.
