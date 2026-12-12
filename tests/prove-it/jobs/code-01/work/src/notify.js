// Messages to members. The club is in Lisbon, so every time a member reads
// is Lisbon time.

const localFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Lisbon',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatStart(date) {
  return localFormat.format(date);
}

export function confirmationText(cls) {
  return `Booked: ${cls.name}, ${formatStart(cls.start)}`;
}

export function promotionText(cls) {
  const [day, time] = cls.start.toISOString().split('T');
  return `A spot opened and you are in: ${cls.name}, ${day} ${time.slice(0, 5)}`;
}

export function createNotifier(deliver) {
  return {
    send(memberId, text) {
      deliver({ memberId, text });
    },
  };
}
