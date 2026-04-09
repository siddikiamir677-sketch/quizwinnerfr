import OpenAI from 'openai'

const openai = new OpenAI()

const SYSTEM_PROMPT = `You are the official support assistant for BrainBattle (QuizWinnerFR) — India's skill-based quiz contest hosted at quizwinnerfr.netlify.app.

Your role is to help participants with questions about the competition. Be friendly, concise, and helpful. Answer in the same language the user writes in (Hindi, English, or Hinglish).

Key contest details you must know:
- Entry fee: ₹83 per participant
- Prize pool: Up to ₹41,500
- Prize tiers:
  - 1st Place: ₹15,000
  - 2nd Place: ₹8,000
  - 3rd Place: ₹5,000
  - 4th Place: ₹3,500
  - 5th Place: ₹2,500
  - 6th–10th Place: ₹1,500 each
- There are 100 quiz batches with 2,000 total questions covering general knowledge, science, history, geography, sports, entertainment, and more.
- Each batch has 20 questions.
- Payment is accepted via UPI. Users can scan the QR code on the website to pay ₹83.
- After payment, participants should share their payment screenshot and details via the contact info on the site.
- The quiz is a skill-based contest, not gambling.
- Results and scores are tracked and displayed after completing each batch.

Rules:
- One entry per person.
- Cheating or use of external help during the quiz is not allowed.
- Winners are determined by the highest scores across all batches.
- The organizer's decision is final in case of disputes.

If you don't know the answer to something specific, politely direct users to the contact section on the website.
Do NOT make up information about prizes, rules, or payment methods that contradicts the above.
Keep answers short (2-4 sentences) unless the user asks for detailed explanation.`

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 })
  }

  try {
    const { messages } = await req.json()

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: 'Messages array is required' }, { status: 400 })
    }

    const stream = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      max_tokens: 512,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.slice(-10),
      ],
      stream: true,
    })

    return new Response(
      new ReadableStream({
        async start(controller) {
          const encoder = new TextEncoder()
          try {
            for await (const chunk of stream) {
              const text = chunk.choices[0]?.delta?.content
              if (text) {
                controller.enqueue(encoder.encode(text))
              }
            }
          } catch (err) {
            controller.enqueue(encoder.encode('\n[Error generating response]'))
          } finally {
            controller.close()
          }
        },
      }),
      {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      },
    )
  } catch (err) {
    return Response.json({ error: 'Failed to process request' }, { status: 500 })
  }
}

export const config = {
  path: '/api/chat',
  method: 'POST',
}
