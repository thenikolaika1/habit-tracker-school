import { uiIcon } from "../uiIcons.js";
// Minimal reusable bottom-sheet modal. No dialog element dependency (wider
// browser/PWA-webview compatibility) — just a fixed-position backdrop + sheet.

let activeModal = null;
let closingBackdrop = null;

export function openModal({ title, bodyHtml, onMount, onClose }) {
  closeModal();
  closingBackdrop?.remove();
  closingBackdrop=null;
  const previousFocus=document.activeElement;
  const app=document.getElementById("app"), wasInert=app?.inert;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const sheet = document.createElement("div");
  sheet.className = "modal-sheet";
  sheet.innerHTML = `
    <div class="modal-header">
      <h2 id="modal-title"></h2>
      <button type="button" class="modal-close" aria-label="Закрыть">${uiIcon("close")}</button>
    </div>
    <div class="modal-body">${bodyHtml}</div>
  `;

  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "modal-title");
  sheet.querySelector("#modal-title").textContent = title;
  backdrop.appendChild(sheet);
  document.body.appendChild(backdrop);
  document.body.style.overflow = "hidden";

  const viewport=window.visualViewport;
  const fitViewport=()=>{if(viewport){backdrop.style.setProperty("--modal-visual-height",viewport.height+"px");backdrop.style.setProperty("--modal-visual-top",viewport.offsetTop+"px");}};
  fitViewport();viewport?.addEventListener("resize",fitViewport);viewport?.addEventListener("scroll",fitViewport);
  let closed=false;
  const close = () => {
    if(closed)return;closed=true;
    document.body.style.overflow = "";
    viewport?.removeEventListener("resize",fitViewport);viewport?.removeEventListener("scroll",fitViewport);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){backdrop.remove();}
    else {
      backdrop.inert=true;backdrop.setAttribute("aria-hidden","true");backdrop.classList.add("is-closing");
      closingBackdrop?.remove();closingBackdrop=backdrop;
      setTimeout(()=>{backdrop.remove();if(closingBackdrop===backdrop)closingBackdrop=null;},160);
    }
    document.removeEventListener("keydown", onKeydown);
    if (activeModal === controller) activeModal = null;
    if(app)app.inert=Boolean(wasInert);
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    if (onClose) onClose();
  };

  const onKeydown = (e) => {
    if (e.key === "Escape") {e.preventDefault();close();}
    else if(e.key==="Tab"){
      const controls=[...sheet.querySelectorAll("button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex='0'],summary")].filter(el=>el.getClientRects().length&&!el.closest("[hidden],[inert]"));
      if(!controls.length)return;
      if(!sheet.contains(document.activeElement)||(e.shiftKey&&document.activeElement===controls[0])||(!e.shiftKey&&document.activeElement===controls.at(-1))){
        e.preventDefault();(e.shiftKey?controls.at(-1):controls[0]).focus();
      }
    }
  };

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  sheet.querySelector(".modal-close").addEventListener("click", close);
  document.addEventListener("keydown", onKeydown);

  const controller = { close, sheet, backdrop };
  activeModal = controller;

  sheet.querySelector(".modal-close").focus({preventScroll:true});
  if(app)app.inert=true;
  if (onMount) onMount(sheet, close);

  return controller;
}

export function closeModal() {
  if (activeModal) activeModal.close();
}

/**
 * A confirm/cancel dialog built on the same in-app modal, instead of the
 * browser's native window.confirm() — which is silently blocked (calling
 * it does nothing, no dialog, no return value change) inside a sandboxed
 * iframe without allow-modals, e.g. an embedded preview. This always
 * works, and matches the app's own styling.
 */
export function openConfirm({ title = "Подтвердите действие", message, confirmLabel = "Подтвердить", cancelLabel = "Отмена", danger = false, onConfirm }) {
  return openModal({
    title,
    bodyHtml: `
      <p class="modal-message">${message}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-block" id="confirm-cancel">${cancelLabel}</button>
        <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"} btn-block" id="confirm-ok">${confirmLabel}</button>
      </div>
    `,
    onMount: (sheet, close) => {
      sheet.querySelector("#confirm-cancel").addEventListener("click", close);
      sheet.querySelector("#confirm-ok").addEventListener("click", () => {
        close();
        onConfirm();
      });
    },
  });
}
