// Live clock and date for the home dashboard.
// Starts on page load and ticks every second.
const Dashboard = {
  timerId: null,

  pad(n) {
    return String(n).padStart(2, "0");
  },

  tick() {
    const now = new Date();
    const clockEl = document.getElementById("clock");
    const dateEl = document.getElementById("date");
    if (clockEl) {
      clockEl.textContent =
        `${this.pad(now.getHours())}:${this.pad(now.getMinutes())}:${this.pad(now.getSeconds())}`;
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
  },

  startClock() {
    this.tick();
    if (this.timerId) clearInterval(this.timerId);
    this.timerId = setInterval(() => this.tick(), 1000);
  },
};