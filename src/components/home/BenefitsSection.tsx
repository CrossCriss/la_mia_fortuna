const BENEFITS = [
  {
    title: "Стильні новинки кожного сезону",
    text: "Ми стежимо за модними тенденціями та щосезону оновлюємо колекції найактуальнішими моделями взуття.",
  },
  {
    title: "Комфорт, перевірений якістю",
    text: "Обираємо лише стильні, зручні та практичні моделі, у яких хочеться ходити щодня.",
  },
  {
    title: "Натуральні матеріали та найкращі фабрики",
    text: "Співпрацюємо з перевіреними виробниками та обираємо якісні матеріали для вашого комфорту.",
  },
  {
    title: "Великий вибір за доступними цінами",
    text: "Широкий асортимент моделей, актуальні кольори та розміри від 36 до 41. Стильне взуття за приємними цінами без зайвих переплат.",
  },
  {
    title: "Турбота про кожну клієнтку",
    text: "Індивідуальний підхід, швидка комунікація, уважне ставлення та допомога з вибором. Для нас важлива кожна покупчиня!",
  },
];

export function BenefitsSection() {
  return (
    <section className="py-12">
      <h2 className="max-w-xl font-display text-[32px] font-semibold leading-[1.05] text-ink md:text-[42px]">
        Чому дівчата обирають нас? ❤
      </h2>
      <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {BENEFITS.map((benefit) => (
          <div key={benefit.title} className="flex flex-col gap-2 border-t-2 border-ink pt-5">
            <span className="font-display text-xl font-semibold text-ink">{benefit.title}</span>
            <span className="text-sm text-ink-soft">{benefit.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
