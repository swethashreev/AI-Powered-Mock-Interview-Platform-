const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve((request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  return new Response(JSON.stringify({
    error: "This endpoint has been retired. Use the dedicated InterviewIQ Edge Functions.",
  }), {
    status: 410,
    headers: { ...headers, "Content-Type": "application/json" },
  });
});
