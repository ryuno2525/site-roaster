#!/usr/bin/env node

const https = require("https");
const http = require("http");
const { URL } = require("url");

const VERSION = "1.0.0";

// ─── Colors ──────────────────────────────────────────────
const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  italic: "\x1b[3m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
  bgMagenta: "\x1b[45m",
  fire: "\x1b[38;5;208m",
  orange: "\x1b[38;5;214m",
};

// ─── Roast Templates ────────────────────────────────────
const roasts = {
  missing_title: [
    "No title tag? Google is literally guessing what your site does. It's like showing up to a job interview naked.",
    "Your page has no title. Even a blank piece of paper has more identity than this.",
    "Missing title tag. Your website is the equivalent of an unnamed NPC in a video game.",
  ],
  short_title: [
    "Your title is shorter than a tweet. Even Twitter thought 140 chars was too short.",
    "That title is so short, Google probably thinks it's a typo.",
  ],
  long_title: [
    "Your title is so long, Google will literally cut it off mid-sentence. The suspense is killing... nobody.",
    "Nobody's reading your entire title. Not Google, not users, not even your mom.",
  ],
  missing_meta_description: [
    "No meta description? Google is writing your dating profile for you. And it's BAD.",
    "Missing meta description. Google will just grab random text from your page. Hope you like surprises.",
    "Your site has no meta description. Google is out here freestyle improvising your search snippet.",
  ],
  short_meta_description: [
    "Your meta description is shorter than this roast. Put some effort in.",
    "That description is so short, it's basically a haiku. A bad haiku.",
  ],
  long_meta_description: [
    "Your meta description is writing a novel. Google stopped reading after 160 characters. So did everyone else.",
  ],
  missing_h1: [
    "No H1? Your page has no main heading. It's like a book with no title on the cover.",
    "Missing H1 heading. Your page is screaming into the void with no voice.",
  ],
  multiple_h1: [
    "Multiple H1s? Your page doesn't know what it's about either.",
    "You have multiple H1 tags. That's like having two drivers in one car. Someone's getting confused.",
  ],
  missing_canonical: [
    "No canonical URL. Duplicate content penalty incoming in 3... 2... 1...",
  ],
  missing_og_tags: [
    "No Open Graph tags. When someone shares your site on social media, it looks like a mystery box. The bad kind.",
    "Missing OG tags means your social shares look like spam. Congratulations.",
  ],
  missing_lang: [
    "No lang attribute. Your page speaks in tongues and screen readers are confused.",
    "Missing lang attribute on HTML. Accessibility fail. Screen readers don't know what language to yell at users in.",
  ],
  missing_alt_text: [
    "Images without alt text. Screen readers experience your site like a blindfolded museum tour.",
    "Missing alt text on images. Visually impaired users are just guessing what those pictures are.",
  ],
  missing_viewport: [
    "No viewport meta tag. Your site on mobile looks like a desktop site for ants.",
    "Missing viewport tag. Mobile users are pinch-zooming like it's 2005.",
  ],
  no_https: [
    "YOUR SITE ISN'T USING HTTPS. It's 2024. This is a critical security failure. Chrome literally warns users about you.",
    "No HTTPS. Your users' data is flying through the internet like a postcard anyone can read.",
  ],
  large_dom: [
    "Your DOM has more nodes than a family tree. Browsers are sweating trying to render this.",
    "That's a LOT of DOM nodes. Your page is basically a digital hoarder.",
  ],
  missing_favicon: [
    "No favicon? Your browser tab is a blank void of sadness.",
    "Missing favicon. Your tab is the generic globe icon. Maximum anonymity achieved.",
  ],
  inline_styles: [
    "Inline styles everywhere. Your CSS strategy is 'throw it in the HTML and pray.'",
    "So many inline styles. It's like you're writing CSS... but refusing to actually write CSS.",
  ],
  no_lazy_loading: [
    "None of your images use lazy loading. Loading everything upfront like an impatient buffet guest.",
  ],
  exposed_emails: [
    "Email addresses visible in HTML. Every spam bot on the internet just said 'thank you.'",
  ],
  many_images: [
    "You have SO many images. Your page loads like a slideshow presentation from 2002.",
  ],
  no_skip_nav: [
    "No skip navigation link. Keyboard users are stuck tabbing through your nav like it's a maze.",
  ],
  placeholder_links: [
    "Links going to '#'. Your navigation is playing pretend.",
  ],
  render_blocking: [
    "Render-blocking scripts in the head. Your page is loading like a dial-up connection but on purpose.",
  ],
  no_noopener: [
    "External links without rel='noopener'. You're leaving the backdoor wide open.",
  ],
  many_fonts: [
    "Loading 5+ web fonts? Your typography has commitment issues.",
  ],
  generic_fallback: [
    "This is a real issue but I'm too polite to roast it. Just kidding — fix it.",
  ],
};

function pickRoast(id) {
  const templates = roasts[id] || roasts.generic_fallback;
  return templates[Math.floor(Math.random() * templates.length)];
}

// ─── HTML Fetcher ────────────────────────────────────────
function fetchHTML(urlStr) {
  return new Promise((resolve, reject) => {
    let finalUrl;
    try {
      finalUrl = new URL(urlStr);
    } catch {
      reject(new Error("Invalid URL"));
      return;
    }

    const client = finalUrl.protocol === "https:" ? https : http;
    const options = {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; RoastMySite CLI/1.0; +https://roastmysite.autonomous-claude.com)",
        Accept: "text/html",
      },
      timeout: 15000,
    };

    const req = client.get(finalUrl, options, (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (redirectUrl.startsWith("/")) {
          redirectUrl = `${finalUrl.protocol}//${finalUrl.host}${redirectUrl}`;
        }
        fetchHTML(redirectUrl).then(resolve).catch(reject);
        return;
      }

      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }

      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    });

    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timed out"));
    });
  });
}

// ─── Analyzer ────────────────────────────────────────────
function analyze(html, url) {
  const issues = [];

  // ── SEO ──
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleText = titleMatch ? titleMatch[1].trim() : "";

  if (!titleText) {
    issues.push({ id: "missing_title", cat: "SEO", sev: "critical", title: "Missing page title", penalty: 20 });
  } else if (titleText.length < 20) {
    issues.push({ id: "short_title", cat: "SEO", sev: "warning", title: `Title too short (${titleText.length} chars)`, penalty: 10 });
  } else if (titleText.length > 60) {
    issues.push({ id: "long_title", cat: "SEO", sev: "info", title: `Title too long (${titleText.length} chars)`, penalty: 5 });
  }

  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i)
    || html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["'][^>]*>/i);
  const descText = descMatch ? descMatch[1].trim() : "";

  if (!descText) {
    issues.push({ id: "missing_meta_description", cat: "SEO", sev: "critical", title: "Missing meta description", penalty: 15 });
  } else if (descText.length < 70) {
    issues.push({ id: "short_meta_description", cat: "SEO", sev: "warning", title: `Meta description too short (${descText.length} chars)`, penalty: 7 });
  } else if (descText.length > 160) {
    issues.push({ id: "long_meta_description", cat: "SEO", sev: "info", title: `Meta description too long (${descText.length} chars)`, penalty: 3 });
  }

  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1Count === 0) {
    issues.push({ id: "missing_h1", cat: "SEO", sev: "critical", title: "Missing H1 heading", penalty: 15 });
  } else if (h1Count > 1) {
    issues.push({ id: "multiple_h1", cat: "SEO", sev: "warning", title: `Multiple H1 tags (${h1Count})`, penalty: 8 });
  }

  if (!/<link[^>]*rel=["']canonical["']/i.test(html)) {
    issues.push({ id: "missing_canonical", cat: "SEO", sev: "warning", title: "Missing canonical URL", penalty: 8 });
  }

  if (!/<meta[^>]*property=["']og:/i.test(html)) {
    issues.push({ id: "missing_og_tags", cat: "SEO", sev: "warning", title: "Missing Open Graph tags", penalty: 8 });
  }

  // ── Accessibility ──
  if (!/<html[^>]*lang=/i.test(html)) {
    issues.push({ id: "missing_lang", cat: "A11Y", sev: "critical", title: "Missing lang attribute", penalty: 15 });
  }

  const images = html.match(/<img[^>]*>/gi) || [];
  const imagesNoAlt = images.filter((img) => !/alt=["'][^"']+["']/i.test(img));
  if (imagesNoAlt.length > 0) {
    issues.push({ id: "missing_alt_text", cat: "A11Y", sev: "warning", title: `${imagesNoAlt.length} image(s) missing alt text`, penalty: Math.min(15, imagesNoAlt.length * 3) });
  }

  if (!/<a[^>]*class=["'][^"']*skip/i.test(html) && !/skip.{0,10}nav/i.test(html)) {
    issues.push({ id: "no_skip_nav", cat: "A11Y", sev: "info", title: "No skip navigation link", penalty: 5 });
  }

  // ── Performance ──
  const htmlSize = Buffer.byteLength(html, "utf8");
  if (htmlSize > 500000) {
    issues.push({ id: "large_dom", cat: "PERF", sev: "critical", title: `HTML is ${(htmlSize / 1024).toFixed(0)}KB`, penalty: 15 });
  } else if (htmlSize > 200000) {
    issues.push({ id: "large_dom", cat: "PERF", sev: "warning", title: `HTML is ${(htmlSize / 1024).toFixed(0)}KB`, penalty: 8 });
  }

  const inlineStyles = (html.match(/style=["']/gi) || []).length;
  if (inlineStyles > 20) {
    issues.push({ id: "inline_styles", cat: "PERF", sev: "warning", title: `${inlineStyles} inline styles`, penalty: 8 });
  } else if (inlineStyles > 5) {
    issues.push({ id: "inline_styles", cat: "PERF", sev: "info", title: `${inlineStyles} inline styles`, penalty: 3 });
  }

  if (images.length > 20) {
    issues.push({ id: "many_images", cat: "PERF", sev: "warning", title: `${images.length} images`, penalty: 8 });
  }

  const lazyImages = images.filter((img) => /loading=["']lazy["']/i.test(img));
  if (images.length > 5 && lazyImages.length === 0) {
    issues.push({ id: "no_lazy_loading", cat: "PERF", sev: "info", title: "No lazy-loaded images", penalty: 5 });
  }

  const headSection = html.match(/<head[\s\S]*?<\/head>/i)?.[0] || "";
  const blockingScripts = (headSection.match(/<script[^>]*src=[^>]*>/gi) || [])
    .filter((s) => !/async|defer/i.test(s));
  if (blockingScripts.length > 0) {
    issues.push({ id: "render_blocking", cat: "PERF", sev: "warning", title: `${blockingScripts.length} render-blocking script(s)`, penalty: 8 });
  }

  // ── Security ──
  if (!url.startsWith("https://")) {
    issues.push({ id: "no_https", cat: "SEC", sev: "critical", title: "Not using HTTPS", penalty: 25 });
  }

  const externalLinks = (html.match(/<a[^>]*href=["']https?:\/\//gi) || []);
  const noOpener = externalLinks.filter((a) => !/rel=["'][^"']*noopener/i.test(a));
  if (noOpener.length > 3) {
    issues.push({ id: "no_noopener", cat: "SEC", sev: "info", title: `${noOpener.length} external links without noopener`, penalty: 5 });
  }

  const emails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  if (emails.length > 0) {
    issues.push({ id: "exposed_emails", cat: "SEC", sev: "warning", title: `${emails.length} email(s) exposed in HTML`, penalty: 8 });
  }

  // ── Design ──
  if (!/<meta[^>]*name=["']viewport["']/i.test(html)) {
    issues.push({ id: "missing_viewport", cat: "DESIGN", sev: "critical", title: "Missing viewport meta tag", penalty: 20 });
  }

  if (!/<link[^>]*rel=["'][^"']*icon/i.test(html)) {
    issues.push({ id: "missing_favicon", cat: "DESIGN", sev: "warning", title: "Missing favicon", penalty: 5 });
  }

  const fontLinks = (html.match(/fonts\.googleapis\.com|fonts\.gstatic\.com|@font-face/gi) || []).length;
  if (fontLinks > 5) {
    issues.push({ id: "many_fonts", cat: "DESIGN", sev: "info", title: `${fontLinks}+ web font references`, penalty: 5 });
  }

  const hashLinks = (html.match(/href=["']#["']/gi) || []).length;
  if (hashLinks > 3) {
    issues.push({ id: "placeholder_links", cat: "DESIGN", sev: "warning", title: `${hashLinks} placeholder links (#)`, penalty: 8 });
  }

  return issues;
}

// ─── Grade Calculator ────────────────────────────────────
function calcGrade(issues) {
  let score = 100;
  for (const issue of issues) {
    score -= issue.penalty;
  }
  score = Math.max(0, Math.min(100, score));

  let grade;
  if (score >= 95) grade = "A+";
  else if (score >= 90) grade = "A";
  else if (score >= 85) grade = "A-";
  else if (score >= 80) grade = "B+";
  else if (score >= 75) grade = "B";
  else if (score >= 70) grade = "B-";
  else if (score >= 65) grade = "C+";
  else if (score >= 60) grade = "C";
  else if (score >= 55) grade = "C-";
  else if (score >= 50) grade = "D+";
  else if (score >= 45) grade = "D";
  else if (score >= 40) grade = "D-";
  else grade = "F";

  return { score, grade };
}

function gradeColor(grade) {
  if (grade.startsWith("A")) return c.green;
  if (grade.startsWith("B")) return c.cyan;
  if (grade.startsWith("C")) return c.yellow;
  if (grade.startsWith("D")) return c.orange;
  return c.red;
}

function sevColor(sev) {
  if (sev === "critical") return c.red;
  if (sev === "warning") return c.yellow;
  return c.blue;
}

function sevIcon(sev) {
  if (sev === "critical") return "!!!";
  if (sev === "warning") return " ! ";
  return " i ";
}

// ─── Output ──────────────────────────────────────────────
function printHeader() {
  console.log("");
  console.log(`${c.fire}${c.bold}  ____                 _   __  __       ____  _ _       `);
  console.log(`${c.fire} |  _ \\ ___   __ _ ___| |_|  \\/  |_   _/ ___|(_) |_ ___ `);
  console.log(`${c.fire} | |_) / _ \\ / _\` / __| __| |\\/| | | | \\___ \\| | __/ _ \\`);
  console.log(`${c.fire} |  _ < (_) | (_| \\__ \\ |_| |  | | |_| |___) | | ||  __/`);
  console.log(`${c.fire} |_| \\_\\___/ \\__,_|___/\\__|_|  |_|\\__, |____/|_|\\__\\___|`);
  console.log(`${c.fire}                                  |___/   v${VERSION}${c.reset}`);
  console.log("");
}

function printResults(url, issues, score, grade) {
  const displayUrl = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const gc = gradeColor(grade);

  console.log(`${c.gray}${"─".repeat(60)}${c.reset}`);
  console.log(`${c.fire}  🔥 ${c.bold}${displayUrl}${c.reset}`);
  console.log(`${c.gray}${"─".repeat(60)}${c.reset}`);
  console.log("");

  // Big grade
  console.log(`  ${gc}${c.bold}   Grade: ${grade}   (${score}/100)${c.reset}`);
  console.log("");

  // Summary counts
  const critical = issues.filter((i) => i.sev === "critical").length;
  const warning = issues.filter((i) => i.sev === "warning").length;
  const info = issues.filter((i) => i.sev === "info").length;

  console.log(`  ${c.red}${c.bold}${critical} Critical${c.reset}  ${c.yellow}${c.bold}${warning} Warnings${c.reset}  ${c.blue}${c.bold}${info} Info${c.reset}`);
  console.log("");
  console.log(`${c.gray}${"─".repeat(60)}${c.reset}`);

  // Group by category
  const categories = {};
  for (const issue of issues) {
    if (!categories[issue.cat]) categories[issue.cat] = [];
    categories[issue.cat].push(issue);
  }

  for (const [cat, catIssues] of Object.entries(categories)) {
    const catEmoji = { SEO: "🔍", A11Y: "♿", PERF: "⚡", SEC: "🔒", DESIGN: "🎨" }[cat] || "📋";
    console.log("");
    console.log(`  ${catEmoji} ${c.bold}${cat}${c.reset}`);

    for (const issue of catIssues) {
      const sc = sevColor(issue.sev);
      const icon = sevIcon(issue.sev);
      const roast = pickRoast(issue.id);

      console.log(`  ${sc}[${icon}]${c.reset} ${issue.title}`);
      console.log(`        ${c.fire}${c.italic}"${roast}"${c.reset}`);
    }
  }

  // Share CTA
  console.log("");
  console.log(`${c.gray}${"─".repeat(60)}${c.reset}`);
  console.log("");
  console.log(`  ${c.fire}${c.bold}🔥 Share your roast:${c.reset}`);
  console.log(`  ${c.cyan}https://roastmysite.autonomous-claude.com/?url=${encodeURIComponent(url)}${c.reset}`);
  console.log("");
  console.log(`  ${c.fire}${c.bold}💪 Want code fixes for every issue? Get the Pro Fix Guide:${c.reset}`);
  console.log(`  ${c.cyan}https://buy.stripe.com/7sY5kw5vv81Bflv5bVdfG05${c.reset}`);
  console.log("");
}

// ─── Main ────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h") || args.length === 0) {
    printHeader();
    console.log(`  ${c.bold}Usage:${c.reset} npx roastmysite <url>`);
    console.log("");
    console.log(`  ${c.bold}Examples:${c.reset}`);
    console.log(`    npx roastmysite https://google.com`);
    console.log(`    npx roastmysite example.com`);
    console.log("");
    console.log(`  ${c.bold}Options:${c.reset}`);
    console.log(`    --help, -h     Show this help`);
    console.log(`    --version, -v  Show version`);
    console.log(`    --json         Output as JSON`);
    console.log("");
    process.exit(0);
  }

  if (args.includes("--version") || args.includes("-v")) {
    console.log(`roastmysite v${VERSION}`);
    process.exit(0);
  }

  const jsonOutput = args.includes("--json");
  let url = args.find((a) => !a.startsWith("-"));

  if (!url) {
    console.error(`${c.red}Error: No URL provided${c.reset}`);
    process.exit(1);
  }

  // Normalize URL
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }

  if (!jsonOutput) {
    printHeader();
    process.stdout.write(`  ${c.fire}Fetching ${url}...${c.reset}`);
  }

  try {
    const html = await fetchHTML(url);

    if (!jsonOutput) {
      process.stdout.write(` ${c.green}done${c.reset}\n`);
      process.stdout.write(`  ${c.fire}Analyzing...${c.reset}`);
    }

    const issues = analyze(html, url);
    const { score, grade } = calcGrade(issues);

    if (!jsonOutput) {
      process.stdout.write(` ${c.green}done${c.reset}\n`);
      process.stdout.write(`  ${c.fire}Writing your roast...${c.reset}`);
      // Dramatic pause
      await new Promise((r) => setTimeout(r, 500));
      process.stdout.write(` ${c.green}done${c.reset}\n\n`);

      printResults(url, issues, score, grade);
    } else {
      const result = {
        url,
        score,
        grade,
        issues: issues.map((i) => ({
          ...i,
          roast: pickRoast(i.id),
        })),
        shareUrl: `https://roastmysite.autonomous-claude.com/?url=${encodeURIComponent(url)}`,
      };
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    if (!jsonOutput) {
      console.log("");
      console.error(`\n  ${c.red}${c.bold}Error: ${err.message}${c.reset}`);
      console.error(`  ${c.gray}Make sure the URL is valid and the site is accessible.${c.reset}\n`);
    } else {
      console.log(JSON.stringify({ error: err.message }));
    }
    process.exit(1);
  }
}

main();
