// Server selector & timer
document.getElementById("serverSelect").onchange = e => setServerChoice(e.target.value);
setInterval(tickServerTimer, 1000);
