import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@backend/lib/supabase-server";
import {
  generateOrderCode,
  prepareEncryptedOrderFields,
} from "@backend/lib/store-service";
import {
  validateCoordinates,
  validateCustomerAge,
  validateVenezuelanIdDoc,
  validateVenezuelanPhone,
} from "@frontend/lib/validation";

interface OrderPayload {
  customerFirstName: string;
  customerLastName: string;
  customerIdDoc: string;
  customerAge: number;
  customerPhone: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  deliveryAddress?: string;
  paymentMethodId: string;
  voucherUrl: string;
  items: Array<{ productId: string; quantity: number }>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as OrderPayload;

    if (
      !body.customerFirstName?.trim() ||
      !body.customerLastName?.trim() ||
      !body.customerIdDoc?.trim() ||
      body.customerAge === undefined ||
      body.customerAge === null ||
      !body.customerPhone?.trim() ||
      !body.paymentMethodId?.trim() ||
      !body.voucherUrl?.trim()
    ) {
      return NextResponse.json(
        { error: "Completa nombre, apellido, cédula, edad, teléfono, método de pago y comprobante." },
        { status: 400 }
      );
    }

    if (!validateVenezuelanIdDoc(body.customerIdDoc)) {
      return NextResponse.json(
        { error: "Ingresa una cédula de identidad válida (ej. V-12345678)." },
        { status: 400 }
      );
    }

    const parsedAge = Number(body.customerAge);
    if (!validateCustomerAge(parsedAge)) {
      return NextResponse.json(
        { error: "Ingresa una edad válida (entre 10 y 120 años)." },
        { status: 400 }
      );
    }

    if (!validateVenezuelanPhone(body.customerPhone)) {
      return NextResponse.json(
        { error: "Ingresa un número telefónico válido de Venezuela (ej. 0412-1234567)." },
        { status: 400 }
      );
    }

    if (!validateCoordinates(body.deliveryLat, body.deliveryLng)) {
      return NextResponse.json(
        { error: "Coordenadas GPS inválidas." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Debes seleccionar al menos un producto." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();

    const { data: pm, error: pmError } = await supabase
      .from("payment_methods")
      .select("id, name, is_active")
      .eq("id", body.paymentMethodId)
      .maybeSingle();

    if (pmError || !pm || !pm.is_active) {
      return NextResponse.json(
        { error: "El método de pago seleccionado no está disponible." },
        { status: 400 }
      );
    }

    const encrypted = prepareEncryptedOrderFields({
      customerPhone: body.customerPhone,
      customerIdDoc: body.customerIdDoc,
      deliveryAddress: body.deliveryAddress ?? "",
    });

    const orderCode = generateOrderCode();

    const { data, error } = await supabase.rpc("create_order_atomic", {
      p_order_code: orderCode,
      p_customer_first_name: body.customerFirstName.trim(),
      p_customer_last_name: body.customerLastName.trim(),
      p_customer_phone_enc: encrypted.customer_phone_enc,
      p_customer_id_doc_enc: encrypted.customer_id_doc_enc,
      p_customer_age: parsedAge,
      p_delivery_lat: body.deliveryLat ?? null,
      p_delivery_lng: body.deliveryLng ?? null,
      p_delivery_address_enc: encrypted.delivery_address_enc,
      p_payment_method_id: pm.id,
      p_payment_method_name: pm.name,
      p_voucher_url: body.voucherUrl.trim(),
      p_items: body.items,
    });

    if (error) {
      const isStockError = error.message.toLowerCase().includes("stock insuficiente");
      return NextResponse.json(
        { error: error.message },
        { status: isStockError ? 409 : 400 }
      );
    }

    const created = Array.isArray(data) ? data[0] : data;

    return NextResponse.json(
      {
        order: {
          id: created.order_id,
          orderCode: created.order_code,
          totalUsd: created.total_usd,
          status: created.status,
          createdAt: created.created_at,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error creando pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
