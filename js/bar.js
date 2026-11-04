/* Writes HH:MM in Europe/London into el now and every 15 seconds. */
export default function initClock(el) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const tick = () => { el.textContent = fmt.format(new Date()); };
  tick();
  return setInterval(tick, 15000);
}
