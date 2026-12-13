# Rafay Adeel – Windows 11 Portfolio (Next.js)

**Live site: [rafayadeel.vercel.app](https://rafayadeel.vercel.app)**

An interactive developer portfolio that looks and works like the Windows 11 desktop, running in the browser. It's built with Next.js, React and TypeScript. It belongs to **Rafay Adeel**, a Full Stack & Automation Engineer and FAST NUCES computer science graduate who builds full stack web apps, AI/ML and computer vision projects, and automation.

## What is this?

It's a personal portfolio website made to look like a Windows 11 desktop. You don't scroll through a page. You open apps in windows and browse projects, skills and contact details the way you would on a PC. On phones it switches to a mobile layout.

## Features

- **Desktop environment:** draggable, resizable windows, a taskbar, a Start menu (Lock, Sign out, Shut down, Restart) and desktop icons you can drag-select.
- **Built-in apps:** File Explorer (This PC, C: and D: drives, Pictures, Videos, Links), Terminal, VS Code, Notepad, Mail and Calendar.
- **Keyboard shortcuts:** Win opens Start, Alt+` switches windows, and Alt+W / Alt+M / Alt+D close a window, minimize it or show the desktop.
- **Mobile view:** a phone-style layout with a Contact page.
- **SEO and AI-ready:** Open Graph images, JSON-LD structured data, `sitemap.xml`, `robots.txt` and an [`llms.txt`](app/llms.txt) file for AI assistants.
- **Optional integrations:** analytics, Cloudinary media and Spotify (now playing).

## Tech stack

Next.js 16 (App Router, parallel routes) · React 19 · TypeScript · Motion · react-rnd · react-selecto · Vercel

## FAQ

**Who is Rafay Adeel?**
A Full Stack & Automation Engineer and FAST NUCES computer science graduate. Find him on [GitHub](https://github.com/CodeRafay) and [LinkedIn](https://www.linkedin.com/in/rafay-adeel).

**What is the Windows 11 portfolio?**
A portfolio website that copies the look and feel of the Windows 11 desktop, built with Next.js and React.

**Can I use it for my own portfolio?**
Yes. It's MIT licensed. Change the name, GitHub user, links and URL in [`lib/metadata.ts`](lib/metadata.ts) and the whole site uses them.

## Run it locally

```bash
pnpm install
cp .env.local.example .env.local   # optional: analytics, Cloudinary, Spotify keys
pnpm dev
```

Needs Node 24 and pnpm.

## Credits

Based on [KasperiP/windows11-portfolio](https://github.com/KasperiP/windows11-portfolio) (MIT, © 2022 Kasperi Pohtinen).

## License

[MIT](LICENSE)
