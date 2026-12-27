const ALLOWED_STATUSES = [
  "CONFIRMED",
  "CONFIRMED_WITH_CHANGES",
  "CANCELLED",
  "CALLBACK_REQUESTED",
  "WRONG_NUMBER",
  "NO_ANSWER"
];

const normalizedStatus = String(typeof status === "undefined" ? "" : status).trim().toUpperCase();
if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
  return { ok: false, error: `Неизвестный статус "${status}". Допустимые: ${ALLOWED_STATUSES.join(", ")}` };
}

let phone = null;
try {
  phone = await Dialer.getCaller();
} catch (e) {}

const result = {
  orderId: typeof orderId === "undefined" ? null : orderId,
  status: normalizedStatus,
  changes: typeof changes === "undefined" || !changes ? null : changes,
  comment: typeof comment === "undefined" || !comment ? null : comment,
  phone,
  updatedAt: new Date().toISOString()
};

await AgentContext.putValue({ key: "order_call_result", value: result });
try {
  await Log.info({ message: `Order ${result.orderId}: ${result.status}`, data: result });
} catch (e) {}

return Object.assign({ ok: true }, result);
