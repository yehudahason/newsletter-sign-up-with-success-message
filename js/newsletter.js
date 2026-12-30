// The demo passes the email between its two pages without exposing it in the URL.
const newsletter = {
  storageKey: "newsletter-email",

  isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  },

  saveEmail(email) {
    sessionStorage.setItem(this.storageKey, email);
  },

  readEmail() {
    try {
      return sessionStorage.getItem(this.storageKey);
    } catch {
      return null;
    }
  },

  clearEmail() {
    try {
      sessionStorage.removeItem(this.storageKey);
    } catch {
      // The user should still be able to dismiss the confirmation.
    }
  },
};
