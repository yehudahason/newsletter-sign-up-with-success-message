const form = document.getElementById("signup-form");
const email = document.getElementById("email");
const emailError = document.getElementById("email-error");
const formError = document.getElementById("form-error");

// Use the same inline feedback for missing and malformed email addresses.
form.noValidate = true;

function hasValidEmail() {
  return email.validity.valid && newsletter.isValidEmail(email.value.trim());
}

function showEmailError() {
  email.setAttribute("aria-invalid", "true");
  email.setAttribute("aria-describedby", "email-error");
  emailError.textContent = "Valid email required";
  email.focus();
}

function clearEmailError() {
  email.removeAttribute("aria-invalid");
  email.removeAttribute("aria-describedby");
  emailError.textContent = "";
}

email.addEventListener("input", () => {
  if (hasValidEmail()) clearEmailError();
  formError.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.textContent = "";

  if (!hasValidEmail()) {
    showEmailError();
    return;
  }

  clearEmailError();

  try {
    newsletter.saveEmail(email.value.trim());
  } catch {
    formError.textContent =
      "Unable to save your email. Please allow browser storage and try again.";
    return;
  }

  window.location.assign("./success.html");
});
