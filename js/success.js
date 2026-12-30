const heading = document.getElementById("success-heading");
const resultEmail = document.getElementById("result-email");
const dismissButton = document.getElementById("dismiss-button");

function showConfirmation() {
  const email = newsletter.readEmail();

  if (!email || !newsletter.isValidEmail(email)) {
    window.location.replace("./index.html");
    return;
  }

  resultEmail.textContent = email;
  heading.focus();
}

dismissButton.addEventListener("click", () => {
  newsletter.clearEmail();
  window.location.replace("./index.html");
});

showConfirmation();

// Avoid showing an old email if the browser restores this page from its cache.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) showConfirmation();
});
