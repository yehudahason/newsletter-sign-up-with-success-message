const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = resolve(__dirname, "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");

function open(t, page = "index.html", email) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    // Actual page navigation is covered separately by Playwright.
    if (!/Not implemented: navigation/.test(error.message)) errors.push(error);
  });

  const dom = new JSDOM(read(page), {
    url: "https://example.test/newsletter/" + page,
    runScripts: "outside-only",
    virtualConsole,
  });
  t.after(() => {
    dom.window.close();
    assert.deepEqual(errors, []);
  });

  const { window } = dom;
  if (email !== undefined) window.sessionStorage.setItem("newsletter-email", email);
  const script = page === "index.html" ? "signup" : "success";
  window.eval(read("js/newsletter.js") + "\n" + read("js/" + script + ".js"));
  return window;
}

function submit(window) {
  const event = new window.Event("submit", { bubbles: true, cancelable: true });
  window.document.querySelector("form").dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
}

function setEmail(window, value) {
  const input = window.document.getElementById("email");
  input.value = value;
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  return input;
}

test("empty and malformed email addresses receive associated errors and focus", (t) => {
  const window = open(t);
  const doc = window.document;
  const input = doc.getElementById("email");
  const error = doc.getElementById("email-error");
  assert.equal(input.labels[0].textContent, "Email address");
  assert.equal(input.required, true);
  assert.equal(input.autocomplete, "email");
  assert.equal(error.getAttribute("role"), "alert");

  for (const value of ["", "invalid", "name@example", "name@@example.com", "name@exa mple.com"]) {
    setEmail(window, value);
    submit(window);
    assert.equal(doc.activeElement, input);
    assert.equal(input.getAttribute("aria-invalid"), "true");
    assert.equal(input.getAttribute("aria-describedby"), error.id);
    assert.equal(error.textContent, "Valid email required");
    assert.equal(input.labels[0].textContent, "Email address");
    assert.equal(window.sessionStorage.getItem("newsletter-email"), null);
  }
});

test("correcting an invalid email clears the error before resubmission", (t) => {
  const window = open(t);
  submit(window);
  const input = setEmail(window, "still-invalid");
  assert.equal(input.getAttribute("aria-invalid"), "true");

  setEmail(window, "person+news@example.com");
  assert.equal(input.hasAttribute("aria-invalid"), false);
  assert.equal(input.hasAttribute("aria-describedby"), false);
  assert.equal(window.document.getElementById("email-error").textContent, "");
  submit(window);
  assert.equal(window.sessionStorage.getItem("newsletter-email"), "person+news@example.com");
  assert.equal(window.localStorage.getItem("newsletter-email"), null);
});

test("successful confirmation renders the email as text and focuses the heading", (t) => {
  const window = open(t, "success.html", "reader@example.com");
  const doc = window.document;
  assert.equal(doc.getElementById("result-email").textContent, "reader@example.com");
  assert.equal(doc.activeElement, doc.getElementById("success-heading"));
  assert.match(doc.title, /Thanks for subscribing/);
  doc.getElementById("dismiss-button").click();
  assert.equal(window.sessionStorage.getItem("newsletter-email"), null);
});

test("storage failure is announced without falsely marking a valid address invalid", (t) => {
  const window = open(t);
  const input = setEmail(window, "reader@example.com");

  window.Storage.prototype.setItem = () => {
    throw new window.DOMException("Storage unavailable", "SecurityError");
  };

  submit(window);
  const error = window.document.getElementById("form-error");
  assert.equal(error.getAttribute("role"), "alert");
  assert.match(error.textContent, /Unable to save your email/);
  assert.equal(input.hasAttribute("aria-invalid"), false);
  assert.equal(input.value, "reader@example.com");
  setEmail(window, "another@example.com");
  assert.equal(error.textContent, "");
});
