const format = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', minute: '2-digit', hour12: true,
});

/** Time at the factory, e.g. "12:29 PM (GMT+8)" */
export const malaysiaTime = (now: Date) => `${format.format(now)} (GMT+8)`;

export const untilNextMinute = () => 60000 - (Date.now() % 60000);
