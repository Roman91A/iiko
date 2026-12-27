const DEMO_ORDER = {
  orderId: "PV-10482",
  customerName: "Роман",
  orderType: "DELIVERY",
  address: "улица Тверская, дом 12, квартира 45, подъезд 2, этаж 5",
  branch: "Павлони на Тверской",
  items: [
    { name: "Пицца Маргарита 30 сантиметров", qty: 1, price: 690, modifiers: ["двойной сыр"] },
    { name: "Паста Карбонара", qty: 2, price: 520, modifiers: [] },
    { name: "Морс клюквенный 0,5 литра", qty: 2, price: 180, modifiers: [] }
  ],
  paymentMethod: "картой курьеру",
  deliveryTime: "в течение 60 минут",
  comment: "позвонить за 10 минут до приезда"
};

async function tryCall(fn) {
  try {
    return await fn();
  } catch (e) {
    return null;
  }
}

function parseJson(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "object") return raw;
  const candidates = [String(raw)];
  try {
    candidates.push(decodeURIComponent(String(raw).replace(/\+/g, " ")));
  } catch (e) {}
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (e) {}
  }
  return null;
}

function pickOrder(data) {
  if (!data || typeof data !== "object") return null;
  if (data.order) return parseJson(data.order);
  if (Array.isArray(data.items) && data.items.length > 0) return data;
  return null;
}

function header(headers, name) {
  const key = Object.keys(headers || {}).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : null;
}

function decodeHeader(value) {
  if (!value) return null;
  try {
    return decodeURIComponent(String(value).replace(/\+/g, " "));
  } catch (e) {
    return String(value);
  }
}

function describeOrder(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const total =
    order.total !== undefined && order.total !== null
      ? order.total
      : items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
  const isPickup = String(order.orderType || "").toUpperCase() === "PICKUP";

  const lines = [
    `Номер заказа: ${order.orderId || "не указан"}`,
    `Имя клиента: ${order.customerName || "не указано"}`,
    `Тип заказа: ${isPickup ? "самовывоз" : "доставка"}`,
    isPickup
      ? `Филиал самовывоза: ${order.branch || "не указан"}`
      : `Адрес доставки: ${order.address || "не указан"}`,
    "Состав заказа:"
  ];
  for (const item of items) {
    const modifiers = Array.isArray(item.modifiers) && item.modifiers.length ? `, модификаторы: ${item.modifiers.join(", ")}` : "";
    const price = item.price !== undefined ? `, ${item.price} руб. за шт.` : "";
    lines.push(`- ${item.name}, ${item.qty || 1} шт.${modifiers}${price}`);
  }
  lines.push(`Итого: ${total} руб.`);
  if (order.paymentMethod) lines.push(`Оплата: ${order.paymentMethod}`);
  if (order.deliveryTime) lines.push(`${isPickup ? "Время готовности" : "Время доставки"}: ${order.deliveryTime}`);
  if (order.comment) lines.push(`Комментарий к заказу: ${order.comment}`);
  return lines.join("\n");
}

const customData = await tryCall(() => ProjectRouter.getCustomData());
const sipHeaders = (await tryCall(() => Dialer.getSipHeaders())) || {};
const dialerPayload = await tryCall(() => Dialer.getPayload());

let order = null;
let source = "demo";

const fromSwitch = pickOrder(customData);
const fromSip = parseJson(header(sipHeaders, "X-Order"));
const fromPayload = pickOrder(dialerPayload);

if (fromSwitch) {
  order = fromSwitch;
  source = "switchTo customData";
} else if (fromSip) {
  order = fromSip;
  source = "SIP header X-Order";
} else if (fromPayload) {
  order = fromPayload;
  source = "dialer payload";
} else {
  order = Object.assign({}, DEMO_ORDER);
}

const sipOrderId = decodeHeader(header(sipHeaders, "X-Order-Id"));
const sipCustomerName = decodeHeader(header(sipHeaders, "X-Customer-Name"));
if (sipOrderId) order.orderId = sipOrderId;
if (sipCustomerName) order.customerName = sipCustomerName;

const summary = describeOrder(order);
const phone = await tryCall(() => Dialer.getCaller());

await AgentContext.putValue({ key: "order_to_confirm", value: summary });
await tryCall(() => Log.info({ message: `Order ${order.orderId} loaded from ${source}`, data: { source, phone, order } }));

return summary;
