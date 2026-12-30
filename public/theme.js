try {
  window.document.documentElement.dataset.theme = window.localStorage.getItem("meu-mes:aparencia") ?? "auto";
} catch {
  window.document.documentElement.dataset.theme = "auto";
}
