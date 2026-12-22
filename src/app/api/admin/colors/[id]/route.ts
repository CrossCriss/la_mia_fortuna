import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CHANGED_ERROR = "Список товарів з цим кольором змінився. Спробуйте ще раз.";

class VariantsChangedError extends Error {}

// Що буде зачеплено видаленням кольору: потрібно для підтверджень в адмінці.
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const color = await prisma.color.findUnique({
    where: { id: params.id },
    select: { name: true },
  });
  if (!color) {
    return NextResponse.json({ error: "Колір не знайдено" }, { status: 404 });
  }

  const found = await prisma.product.findMany({
    where: { variants: { some: { colorId: params.id } } },
    select: { id: true, name: true, variants: { select: { colorId: true } } },
  });

  let variantCount = 0;
  const products = found
    .map((product) => {
      const withColor = product.variants.filter((v) => v.colorId === params.id).length;
      variantCount += withColor;
      return {
        id: product.id,
        name: product.name,
        losesAllVariants: withColor === product.variants.length,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "uk"));

  return NextResponse.json({ name: color.name, variantCount, products });
}

// Без confirmVariants видаляється лише невикористаний колір. З ним колір
// видаляється разом з варіантами, якщо їх кількість збігається з підтвердженою.
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const confirmParam = new URL(request.url).searchParams.get("confirmVariants");
  const confirmed = confirmParam === null ? null : Number(confirmParam);

  if (confirmParam !== null && !(/^\d+$/.test(confirmParam) && Number(confirmParam) > 0)) {
    return NextResponse.json({ error: "Некоректне підтвердження" }, { status: 400 });
  }

  try {
    if (confirmed === null) {
      await prisma.color.delete({ where: { id: params.id } });
    } else {
      await prisma.$transaction(async (tx) => {
        const where = { colorId: params.id };
        if ((await tx.productVariant.count({ where })) !== confirmed) {
          throw new VariantsChangedError();
        }
        const deleted = await tx.productVariant.deleteMany({ where });
        if (deleted.count !== confirmed) throw new VariantsChangedError();
        await tx.color.delete({ where: { id: params.id } });
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    if (error instanceof VariantsChangedError) {
      return NextResponse.json({ error: CHANGED_ERROR }, { status: 409 });
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        {
          error:
            confirmed === null
              ? "Не можна видалити колір, поки є товари з цим кольором"
              : CHANGED_ERROR,
        },
        { status: 409 }
      );
    }
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Колір не знайдено" }, { status: 404 });
    }
    throw error;
  }
}
