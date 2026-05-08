import { serve } from "https://deno.land/std/http/server.ts";

// ========================================
// HEADERS CORS - Permitir acceso desde el frontend
// ========================================
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ========================================
// EDGE FUNCTION - Crear preferencia de pago en Mercado Pago
// ========================================
serve(async (req) => {
  // PASO 1: Responder a requests OPTIONS (CORS preflight)
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  // PASO 2: Validar que sea un POST
  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  // PASO 3: Obtener el carrito desde el request
  let body;
  try {
    body = await req.json();
    console.log("Request body received:", body);
  } catch (error) {
    console.error("JSON parse error:", error);
    return new Response(
      JSON.stringify({ error: "Invalid JSON body" }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
    console.error("Invalid payment items:", body);
    return new Response(
      JSON.stringify({ error: "Invalid payment items", details: body }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  // PASO 4: Obtener el Access Token de Mercado Pago
  const accessToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
  console.log("Access token configured:", !!accessToken);

  // Si no hay token, devolver error claro
  if (!accessToken) {
    console.error("MERCADOPAGO_ACCESS_TOKEN not found");
    // DEVOLVER UN MOCK INIT_POINT PARA TESTEAR EL FLUJO
    console.warn("Using MOCK init_point for testing - TOKEN NOT CONFIGURED");
    
    return new Response(
      JSON.stringify({
        id: "test-preference-123",
        init_point: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=test-mock-123",
        client_id: "test-client",
        warning: "This is a TEST mode - configure MERCADOPAGO_ACCESS_TOKEN to use real Mercado Pago"
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  // PASO 5: Llamar a la API real de Mercado Pago
  try {
    console.log("Calling Mercado Pago API...");
    
    const mpItems = body.items.map((item) => ({
      title: item.title,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price),
      currency_id: "ARS",
    }));

    const mpPayload = {
      items: mpItems,
      back_urls: {
        success: "http://127.0.0.1:5500/index/success.html",
        failure: "http://127.0.0.1:5500/index/failure.html",
        pending: "http://127.0.0.1:5500/index/pending.html",
      },
    };

    console.log("Mercado Pago payload:", mpPayload);

    const mpResponse = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`,
        },
        body: JSON.stringify(mpPayload),
      }
    );

    const data = await mpResponse.json();
    console.log("Mercado Pago response status:", mpResponse.status);

    // PASO 6: Validar respuesta
    if (!mpResponse.ok) {
      console.error("Mercado Pago API error:", data);
      return new Response(
        JSON.stringify({
          error: "Failed to create payment preference",
          details: data,
          request: {
            items: mpItems,
            currency_id: "ARS",
          },
        }),
        {
          status: mpResponse.status,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // PASO 7: Devolver respuesta exitosa con init_point
    console.log("Success! Returning init_point");
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error creating preference:", error.message);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        message: error.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});