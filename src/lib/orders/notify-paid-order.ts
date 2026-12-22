import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-config";
import { formatNewOrderMessage, sendTelegramMessage } from "@/lib/notify/telegram";
import { sendOrderEmail } from "@/lib/notify/email";

// Повне сповіщення про нове замовлення з оплатою карткою: шлеться один раз,
// коли оплата вперше підтверджена (виклик лише після updateMany з count === 1).
// Збій не повинен ламати вебхук чи сторінку, тому все в try/catch; await
// обов'язковий, бо на serverless незавершений запит обривається.
export async function notifyPaidCardOrder(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) {
      console.error(`Сповіщення про оплату: замовлення ${orderId} не знайдено`);
      return;
    }
    await Promise.all([
      sendTelegramMessage(formatNewOrderMessage(order, `${getSiteUrl()}/admin/orders/${order.id}`), {
        order: { id: order.id, status: order.status },
      }),
      sendOrderEmail(order),
    ]);
  } catch (error) {
    console.error("Не вдалося надіслати сповіщення про оплату:", error instanceof Error ? error.message : error);
  }
}
