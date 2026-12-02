// ------------------------------------------------------------
// client/login.ts
// Browser code for index.html. It:
//   - switches between the Login and Signup forms
//   - sends the form data to our server using fetch()
//   - shows the server's reply on the page
// The server turns this file into JavaScript at /js/login.js
// ------------------------------------------------------------

import type { ApiResponse, LoginBody, SignupBody } from "../shared/types";

// ---------- Helper: find an element by id, with the right type ----------
// e.g. getEl<HTMLInputElement>("loginEmail") gives us an input,
// so TypeScript knows it has a .value property.
function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found in the HTML`);
  return el as T;
}

const loginTab = getEl<HTMLButtonElement>("loginTab");
const signupTab = getEl<HTMLButtonElement>("signupTab");
const loginForm = getEl<HTMLFormElement>("loginForm");
const signupForm = getEl<HTMLFormElement>("signupForm");
const message = getEl<HTMLParagraphElement>("message");

// ---------- Show a message (green = success, red = error) ----------
function showMessage(text: string, isSuccess: boolean): void {
  message.textContent = text;
  message.className = isSuccess ? "success" : "error";
}

// ---------- Switch tabs ----------
function showLogin(): void {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  message.textContent = "";
}

function showSignup(): void {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  message.textContent = "";
}

loginTab.addEventListener("click", showLogin);
signupTab.addEventListener("click", showSignup);

// ---------- Helper: send data to the server ----------
async function postData(
  url: string,
  data: SignupBody | LoginBody
): Promise<{ ok: boolean; result: ApiResponse }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = (await response.json()) as ApiResponse;
  return { ok: response.ok, result };
}

// ---------- SIGNUP ----------
signupForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault(); // stop the page from reloading

  const data: SignupBody = {
    name: getEl<HTMLInputElement>("signupName").value,
    email: getEl<HTMLInputElement>("signupEmail").value,
    password: getEl<HTMLInputElement>("signupPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/signup", data);
    showMessage(result.message, ok);
    if (ok) {
      signupForm.reset();
      // After 1.5 seconds, switch to the login form
      setTimeout(() => {
        showLogin();
        showMessage("Account created. Please login.", true);
      }, 1500);
    }
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();

  const data: LoginBody = {
    email: getEl<HTMLInputElement>("loginEmail").value,
    password: getEl<HTMLInputElement>("loginPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/login", data);
    showMessage(result.message, ok);
    if (ok && result.user) {
      // Remember the user in the browser, then go to the dashboard
      localStorage.setItem("vvUser", JSON.stringify(result.user));
      setTimeout(() => (window.location.href = "dashboard.html"), 800);
    }
  } catch {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});
