// ------------------------------------------------------------
// public/script.js
// Runs in the browser. It:
//   - switches between the Login and Signup forms
//   - sends the form data to our server using fetch()
//   - shows the server's reply on the page
// ------------------------------------------------------------

const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const message = document.getElementById("message");

// ---------- Show a message (green = success, red = error) ----------
function showMessage(text, isSuccess) {
  message.textContent = text;
  message.className = isSuccess ? "success" : "error";
}

// ---------- Switch tabs ----------
function showLogin() {
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginTab.classList.add("active");
  signupTab.classList.remove("active");
  message.textContent = "";
}

function showSignup() {
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupTab.classList.add("active");
  loginTab.classList.remove("active");
  message.textContent = "";
}

loginTab.addEventListener("click", showLogin);
signupTab.addEventListener("click", showSignup);

// ---------- Helper: send data to the server ----------
async function postData(url, data) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  return { ok: response.ok, result };
}

// ---------- SIGNUP ----------
signupForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the page from reloading

  const data = {
    name: document.getElementById("signupName").value,
    email: document.getElementById("signupEmail").value,
    password: document.getElementById("signupPassword").value,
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
  } catch (err) {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const data = {
    email: document.getElementById("loginEmail").value,
    password: document.getElementById("loginPassword").value,
  };

  try {
    const { ok, result } = await postData("/api/login", data);
    showMessage(result.message, ok);
    if (ok) {
      // Remember the user's name in the browser, then go to the dashboard
      localStorage.setItem("vvUser", JSON.stringify(result.user));
      setTimeout(() => (window.location.href = "dashboard.html"), 800);
    }
  } catch (err) {
    showMessage("Cannot reach the server. Is it running?", false);
  }
});
