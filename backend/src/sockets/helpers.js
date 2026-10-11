const OBJECT_ID = /^[a-f\d]{24}$/i;

export function isId(value) {
  return typeof value === 'string' && OBJECT_ID.test(value);
}

export function reply(ack, response) {
  if (typeof ack === 'function') ack(response);
}