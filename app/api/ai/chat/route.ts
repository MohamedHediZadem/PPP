import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PYTHON_AI_URL = process.env.PYTHON_AI_URL || "http://localhost:8000";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("institution_id")
      .eq("id", user.id)
      .single();

    if (!profile?.institution_id) {
      return NextResponse.json({ error: "No institution linked" }, { status: 403 });
    }

    const body = await req.json();
    const { conversationId, message } = body;

    let convId = conversationId;

    // 1. Create conversation if it doesn't exist
    if (!convId) {
      const { data: newConv, error: convError } = await supabase
        .from("ai_conversations")
        .insert({
          user_id: user.id,
          institution_id: profile.institution_id,
          title: message.substring(0, 40) + "...",
        })
        .select()
        .single();

      if (convError) throw convError;
      convId = newConv.id;
    }

    // 2. Insert user message
    const { error: msgError } = await supabase.from("ai_messages").insert({
      conversation_id: convId,
      role: "user",
      content: message,
    });

    if (msgError) throw msgError;

    // 3. Fetch past messages for context
    const { data: history } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });

    // 4. Call Python Backend
    const pyRes = await fetch(`${PYTHON_AI_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        institution_id: profile.institution_id,
        messages: history || [],
      }),
    });

    if (!pyRes.ok) {
      throw new Error(`Python API responded with ${pyRes.status}`);
    }

    const pyData = await pyRes.json();
    const aiResponse = pyData.response || "Désolé, une erreur s'est produite.";

    // 5. Insert AI message
    await supabase.from("ai_messages").insert({
      conversation_id: convId,
      role: "ai",
      content: aiResponse,
    });

    // Update conversation timestamp
    await supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", convId);

    return NextResponse.json({
      conversationId: convId,
      response: aiResponse,
    });
  } catch (error: any) {
    console.error("AI Chat Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
