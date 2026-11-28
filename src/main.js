// Muse Multi Account Launcher - plain JS, no framework.
// Accounts are stored in this main window only, as a name and an id.
// No password is ever stored here. Login lives inside each account's
// own WebView profile folder on the laptop.
(function () {
  "use strict";

  var ACCOUNTS_KEY = "muse_accounts_v1";
  var LIMIT_KEY = "muse_cache_limit_mb_v1";
  var DEFAULT_LIMIT_MB = 500;

  // Tauri v2 plain JS: the bridge is window.__TAURI_INTERNALS__.invoke.
  // window.__TAURI__.core.invoke only exists with the npm API package,
  // which this plain HTML frontend does not use, so checking only that
  // always returned null and every button failed with "Tauri bridge
  // nahi mila". Check all known shapes, fresh on every call.
  function getInvoke() {
    if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function") {
      return window.__TAURI_INTERNALS__.invoke.bind(window.__TAURI_INTERNALS__);
    }
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === "function") {
      return window.__TAURI__.core.invoke.bind(window.__TAURI__.core);
    }
    if (window.__TAURI__ && typeof window.__TAURI__.invoke === "function") {
      return window.__TAURI__.invoke.bind(window.__TAURI__);
    }
    return null;
  }
  var tauriInvoke = getInvoke();

  function $(id) { return document.getElementById(id); }

  function loadAccounts() {
    try {
      var raw = localStorage.getItem(ACCOUNTS_KEY);
      if (!raw) { return []; }
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveAccounts(list) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  }

  function getLimitMb() {
    var v = parseInt(localStorage.getItem(LIMIT_KEY) || "", 10);
    if (!v || v < 100) { return DEFAULT_LIMIT_MB; }
    return v;
  }

  function formatBytes(bytes) {
    if (!bytes) { return "0 MB"; }
    var mb = bytes / (1024 * 1024);
    if (mb < 1) { return Math.round(bytes / 1024) + " KB"; }
    return mb.toFixed(1) + " MB";
  }

  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function profileSize(id) {
    if (!tauriInvoke) { return 0; }
    try {
      var size = await tauriInvoke("profile_size", { account_id: id });
      return typeof size === "number" ? size : 0;
    } catch (e) { return 0; }
  }

  async function render() {
    var list = loadAccounts();
    var ul = $("account-list");
    var empty = $("no-accounts");
    var limitMb = getLimitMb();
    ul.innerHTML = "";
    empty.hidden = list.length > 0;
    for (var i = 0; i < list.length; i++) {
      (function (acc) {
        var li = document.createElement("li");
        li.className = "account";
        li.innerHTML =
          '<div class="name">' + esc(acc.label) + "</div>" +
          '<div class="meta">Cache: <span class="size">gin rahe hain...</span></div>' +
          '<div class="row">' +
          '<button class="primary open-btn">Kholein</button>' +
          '<button class="rename-btn">Naam badlein</button>' +
          '<button class="clear-btn">Cache saaf karein</button>' +
          '<button class="danger remove-btn">Hatayein</button>' +
          "</div>";
        ul.appendChild(li);

        li.querySelector(".open-btn").addEventListener("click", function () {
          openAccount(acc);
        });
        li.querySelector(".rename-btn").addEventListener("click", function () {
          var next = window.prompt("Naya naam likhein:", acc.label);
          if (next && next.trim()) {
            acc.label = next.trim().slice(0, 60);
            var all = loadAccounts();
            for (var j = 0; j < all.length; j++) {
              if (all[j].id === acc.id) { all[j].label = acc.label; }
            }
            saveAccounts(all);
            render();
          }
        });
        li.querySelector(".clear-btn").addEventListener("click", function () {
          clearCache(acc);
        });
        li.querySelector(".remove-btn").addEventListener("click", function () {
          removeAccount(acc);
        });

        profileSize(acc.id).then(function (bytes) {
          var sizeEl = li.querySelector(".size");
          if (!sizeEl) { return; }
          var mb = bytes / (1024 * 1024);
          sizeEl.textContent = formatBytes(bytes);
          if (mb > limitMb) {
            sizeEl.textContent += " - limit se zyada hai";
            sizeEl.classList.add("over");
          }
        });
      })(list[i]);
    }
  }

  async function openAccount(acc) {
    tauriInvoke = getInvoke();
    if (!tauriInvoke) {
      window.alert("Tauri bridge nahi mila. App ko cargo tauri dev ya build se chalayein.");
      return;
    }
    try {
      await tauriInvoke("open_account", { account_id: acc.id, label: acc.label });
    } catch (e) {
      window.alert("Account kholne me masla aaya: " + e);
    }
  }

  async function clearCache(acc) {
    var ok = window.confirm(
      "Cache saaf karne se '" + acc.label + "' se logout ho jayega aur dobara login karna parega. Phir bhi saaf karein?"
    );
    if (!ok) { return; }
    if (!tauriInvoke) { return; }
    try {
      var freed = await tauriInvoke("clear_profile", { account_id: acc.id });
      window.alert("Cache saaf ho gaya. " + formatBytes(freed) + " khali hua.");
      render();
    } catch (e) {
      window.alert("Cache saaf karne me masla aaya: " + e);
    }
  }

  function removeAccount(acc) {
    var ok = window.confirm(
      "Account '" + acc.label + "' launcher se hat jayega. Is ki profile aur login bhi delete ho jayegi. Phir bhi hatayein?"
    );
    if (!ok) { return; }
    if (tauriInvoke) {
      tauriInvoke("clear_profile", { account_id: acc.id }).catch(function () {});
    }
    var all = loadAccounts().filter(function (a) { return a.id !== acc.id; });
    saveAccounts(all);
    render();
  }

  function addAccount() {
    var input = $("account-name");
    var err = $("add-error");
    var name = input.value.trim();
    if (!name) {
      err.textContent = "Pehle account ka naam likhein.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var list = loadAccounts();
    list.push({ id: "acc_" + Date.now().toString(36) + Math.floor(Math.random() * 1000), label: name.slice(0, 60) });
    saveAccounts(list);
    input.value = "";
    render();
  }

  async function loadVpn() {
    tauriInvoke = getInvoke();
    var badge = $("vpn-badge");
    var info = $("vpn-info");
    if (!tauriInvoke) {
      badge.textContent = "VPN: WireGuard app me Active check karein";
      info.textContent = "Tauri bridge nahi mila, is liye VPN info yahan nahi dikh rahi. WireGuard app me tunnel Active check karein.";
      return;
    }
    try {
      var vpn = await tauriInvoke("get_vpn_info");
      badge.textContent = "VPN server: " + vpn.server_ip + " (" + vpn.city + ")";
      info.innerHTML =
        "<p><strong>Server IP:</strong> " + esc(vpn.server_ip) + "<br>" +
        "<strong>Endpoint:</strong> " + esc(vpn.endpoint) + "<br>" +
        "<strong>Location:</strong> " + esc(vpn.city) + ", " + esc(vpn.country) + "<br>" +
        "<strong>Tunnel:</strong> " + esc(vpn.tunnel) + "</p>" +
        "<p class=\"hint\">" + esc(vpn.note) + "</p>";
    } catch (e) {
      badge.textContent = "VPN: WireGuard app me Active check karein";
      info.textContent = "VPN info nahi mili. WireGuard app me tunnel Active check karein.";
    }
  }

  function init() {
    $("cache-limit").value = String(getLimitMb());
    $("add-btn").addEventListener("click", addAccount);
    $("account-name").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { addAccount(); }
    });
    $("save-settings").addEventListener("click", function () {
      var v = parseInt($("cache-limit").value, 10);
      if (!v || v < 100) { v = DEFAULT_LIMIT_MB; }
      if (v > 2000) { v = 2000; }
      localStorage.setItem(LIMIT_KEY, String(v));
      $("cache-limit").value = String(v);
      window.alert("Settings save ho gayi. Cache limit " + v + " MB hai.");
      render();
    });
    $("ip-check-btn").addEventListener("click", async function () {
      tauriInvoke = getInvoke();
      if (!tauriInvoke) {
        window.open("https://www.whatismyip.com/", "_blank");
        return;
      }
      try { await tauriInvoke("open_ip_check"); }
      catch (e) { window.alert("IP check kholne me masla aaya: " + e); }
    });
    tauriInvoke = getInvoke();
    if (tauriInvoke) {
      tauriInvoke("get_profiles_dir").then(function (dir) {
        $("profiles-dir").textContent = "Profiles yahan save hote hain: " + dir;
      }).catch(function () {});
    }
    loadVpn();
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
