// Server selector & timer
document.getElementById("serverSelect").onchange = e => {
  serverId = e.target.value;
  localStorage.setItem("ppt_server", serverId);
  document.querySelectorAll("[data-srv-pick]").forEach(b => {
    const isOn = b.dataset.srvPick === serverId;
    b.classList.toggle("active", isOn);
    if (b.getAttribute("role") === "menuitemradio") b.setAttribute("aria-checked", isOn ? "true" : "false");
  });
  tickServerTimer();
  if (active === "creatures" && creaNow) renderContent();
};
setInterval(tickServerTimer, 1000);
