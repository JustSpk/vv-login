// ------------------------------------------------------------
// client/dashboard.ts
// Browser code for dashboard.html.
// The server turns this file into JavaScript at /js/dashboard.js
// ------------------------------------------------------------

import type { PublicUser } from "../shared/types";

// Read the user we saved in login.ts after login
// (localStorage.getItem returns a string, or null if nothing is saved)
const saved: string | null = localStorage.getItem("vvUser");
const user: PublicUser | null = saved ? (JSON.parse(saved) as PublicUser) : null;

if (!user) {
  // Nobody is logged in -> go back to the login page
  window.location.href = "index.html";
} else {
  document.getElementById("userName")!.textContent = user.name;
  document.getElementById("userEmail")!.textContent = user.email;
  // The "!" tells TypeScript: "trust me, this element exists in the HTML"
}

// Logout = forget the user and go back to the login page
document.getElementById("logoutBtn")!.addEventListener("click", () => {
  localStorage.removeItem("vvUser");
  window.location.href = "index.html";
});
