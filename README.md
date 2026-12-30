# Frontend Mentor - Newsletter sign-up form with success message

This is my solution to the [Newsletter sign-up form with success message challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/newsletter-signup-form-with-success-message-3FC1AZbNrv).

## Overview

A responsive newsletter sign-up form built with vanilla JavaScript, with email validation, accessible error feedback, and a separate confirmation page.

### Features

- Responsive mobile, tablet, and desktop layouts
- Client-side email validation with inline error messages
- Confirmation page displaying the submitted email address
- Dismissible confirmation message
- Keyboard navigation and screen-reader support
- Locally hosted Roboto fonts
- Temporary email storage using `sessionStorage`

This project is a frontend demonstration. It does not send emails or submit subscriptions to a backend.

### Screenshot

![Newsletter sign-up form screenshot](./screenshot.png)

### Links

- [Live site](https://yehudahason.github.io/newsletter-sign-up-with-success-message/)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/newsletter-signup-form-with-success-message-3FC1AZbNrv)
- [Source code](https://github.com/yehudahason/newsletter-sign-up-with-success-message)

## My process

### Built with

- Semantic HTML5
- CSS custom properties
- CSS Flexbox
- Mobile-first responsive design
- Responsive images with the `picture` element
- Vanilla JavaScript
- Web Storage API
- Node.js test runner, jsdom, Playwright, and axe-core

### Accessibility

- Native form controls, explicit labels, and email autocomplete
- Visible keyboard focus indicators
- Inline validation with `aria-invalid`, `aria-describedby`, and live error announcements
- Focus management after invalid submissions and successful sign-up
- Improved color contrast and support for forced-colors mode
- Decorative illustrations hidden from assistive technologies
- Responsive content that can expand without clipping

### What I learned

- How to combine native HTML email validation with custom feedback.
- How to associate validation messages with their corresponding form controls without changing their accessible names.
- How to manage keyboard focus across page navigation and form errors.
- How to use session storage to transfer data between pages without exposing email addresses in the URL.
- How to separate shared styles, page-specific styles, and application logic.
- How to test form behavior, keyboard navigation, responsive layouts, and accessibility with automated tools.

## Project structure

```text
.
├── assets/             # Local fonts and illustrations
├── css/
│   ├── base.css        # Shared styles and design tokens
│   ├── signup.css      # Sign-up page styles
│   └── success.css     # Confirmation page styles
├── js/
│   ├── newsletter.js   # Shared validation and session storage
│   ├── signup.js       # Form interactions and validation
│   └── success.js      # Confirmation and dismissal
├── tests/
│   ├── newsletter.test.cjs
│   └── browser/
├── design/             # Original challenge design references
├── index.html
└── success.html
```

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/newsletter-sign-up-with-success-message.git
cd newsletter-sign-up-with-success-message
```

Open the project with a local static server, such as VS Code Live Server. No frontend build step is required.

## Testing

Use Node.js 24 or a compatible version, then install the development dependencies:

```bash
npm ci
```

Run the DOM tests:

```bash
npm test
```

Install Chromium for Playwright and run the browser tests:

```bash
npx playwright install chromium
npm run test:browser
```

The tests cover email validation, error recovery, focus management, confirmation and dismissal, responsive layouts, and automated WCAG A/AA accessibility checks with axe-core.

## Author

- GitHub - [Yehuda Hason](https://github.com/yehudahason)
- Frontend Mentor - [@yehudahason](https://www.frontendmentor.io/profile/yehudahason)
