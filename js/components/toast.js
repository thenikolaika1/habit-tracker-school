import { uiIcon } from "../uiIcons.js";

let hideTimer = null;
let revealFrame = null;

export function showToast(message, icon = "info") {
  let toast = document.getElementById("app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    toast.className = "app-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = '<span class="toast-symbol"></span><span class="toast-text"></span>';
    document.body.appendChild(toast);
  }
  toast.querySelector(".toast-symbol").innerHTML = uiIcon(icon);
  toast.querySelector(".toast-text").textContent = message;
  cancelAnimationFrame(revealFrame);
  toast.classList.remove("is-visible");
  revealFrame = requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}
