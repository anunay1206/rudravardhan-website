/* Google sign-in through Firebase Authentication.
   Loaded only on login.html. After Google confirms who the visitor is, site.js
   links them to an RNPL customer account (window.RNPL.googleLogin). */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Public project identifiers (not secrets): they only tell Google which Firebase project this is.
const firebaseConfig = {
  apiKey: "AIzaSyB-IlfFMjMa-7Vi-jDK3GFHfMeQ0Z1TJ3c",
  authDomain: "rnpl-website.firebaseapp.com",
  projectId: "rnpl-website",
  storageBucket: "rnpl-website.firebasestorage.app",
  messagingSenderId: "611228072697",
  appId: "1:611228072697:web:47ce767698fd7d6c760028"
};

const auth = getAuth(initializeApp(firebaseConfig));
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const btns = Array.from(document.querySelectorAll(".google-btn"));
let errBox = document.querySelector(".google-error");
const R = () => window.RNPL;
const L = (en, hi) => (R() ? R().L(en, hi) : en);

function showError(msg) { if (errBox) { errBox.textContent = msg; errBox.hidden = false; } }
function busy(on, b) { btns.forEach((x) => { x.disabled = on; }); if (b) b.classList.toggle("is-busy", on); }

function finish(user) {
  if (!user || !user.email) return showError(L("Google did not share an email address. Please try another account.", "Google ने ईमेल नहीं दिया। कृपया दूसरा खाता आज़माएं।"));
  R().googleLogin({ uid: user.uid, name: user.displayName || user.email.split("@")[0], email: user.email, photo: user.photoURL || "" });
  // The RNPL session now carries the login; Firebase's own session is not needed after this.
  signOut(auth).catch(() => {});
}

function explain(e) {
  const c = (e && e.code) || "";
  if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
  if (c === "auth/unauthorized-domain") return showError("This web address is not yet allowed in Firebase (Authentication → Settings → Authorized domains).");
  if (c === "auth/operation-not-allowed") return showError("Google sign-in is not turned on in Firebase yet (Authentication → Sign-in method → Google).");
  if (c === "auth/network-request-failed") return showError(L("No internet connection. Please try again.", "इंटरनेट कनेक्शन नहीं है। फिर से कोशिश करें।"));
  showError(L("Google sign-in did not work. Please try again or use your mobile number and password.", "Google लॉगिन नहीं हुआ। फिर से कोशिश करें या मोबाइल नंबर और पासवर्ड से लॉगिन करें।"));
  console.warn("Google sign-in:", e);
}

// Finish a sign-in that went through a full-page redirect (used when pop-ups are blocked).
getRedirectResult(auth).then((r) => { if (r && r.user) finish(r.user); }).catch(explain);

btns.forEach((btn) => {
  btn.hidden = false;
  btn.addEventListener("click", () => {
    document.querySelectorAll(".google-error").forEach((x) => { x.hidden = true; });
    errBox = btn.parentNode.querySelector(".google-error");
    busy(true, btn);
    signInWithPopup(auth, provider)
      .then((r) => finish(r.user))
      .catch((e) => {
        if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return signInWithRedirect(auth, provider);
        explain(e);
      })
      .finally(() => busy(false, btn));
  });
});
