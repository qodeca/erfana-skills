// Messages wait in the data file until the mail program picks them up.

export function addMessage(data, date, memberId, toolId, kind) {
  const member = data.members.find((m) => m.id === memberId);
  if (!member?.email) return;
  data.messages.push({ date, memberId, toolId, kind });
}

export function removeMessagesTo(data, memberId) {
  data.messages = data.messages.filter((m) => m.memberId !== memberId);
}
