const MOCK_ORDER = {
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

function describeOrder(order) {
  const total = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const isPickup = order.orderType === "PICKUP";

  const lines = [
    `Номер заказа: ${order.orderId}`,
    `Имя клиента: ${order.customerName}`,
    `Тип заказа: ${isPickup ? "самовывоз" : "доставка"}`,
    isPickup ? `Филиал самовывоза: ${order.branch}` : `Адрес доставки: ${order.address}`,
    "Состав заказа:"
  ];
  for (const item of order.items) {
    const modifiers = item.modifiers.length ? `, модификаторы: ${item.modifiers.join(", ")}` : "";
    lines.push(`- ${item.name}, ${item.qty} шт.${modifiers}, ${item.price} руб. за шт.`);
  }
  lines.push(`Итого: ${total} руб.`);
  lines.push(`Оплата: ${order.paymentMethod}`);
  lines.push(`${isPickup ? "Время готовности" : "Время доставки"}: ${order.deliveryTime}`);
  if (order.comment) lines.push(`Комментарий к заказу: ${order.comment}`);
  return lines.join("\n");
}

const summary = describeOrder(MOCK_ORDER);
await AgentContext.putValue({ key: "order_to_confirm", value: summary });

return summary;
