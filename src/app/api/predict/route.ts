import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';

// Rate limiting
const rateLimitMap = new Map<string, number[]>();
const MAX_REQUESTS = 30;
const TIME_WINDOW = 60 * 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = rateLimitMap.get(ip) || [];
  const recent = timestamps.filter(t => now - t < TIME_WINDOW);
  if (recent.length >= MAX_REQUESTS) return false;
  recent.push(now);
  rateLimitMap.set(ip, recent);
  return true;
}

// Normalize job title for cache key: lowercase, trimmed, single spaces
function normalizeJobTitle(title: string): string {
  return title.toLowerCase().trim().replace(/\s+/g, ' ');
}

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 15000,
    maxRetries: 2,
  });
}

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_ANON_KEY || ''
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 'unknown';
    
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Slow down — too many requests. Try again in a bit.' },
        { status: 429 }
      );
    }

    const { jobTitle } = await request.json();

    if (!jobTitle || typeof jobTitle !== 'string' || jobTitle.trim().length === 0) {
      return NextResponse.json({ error: 'Job title is required' }, { status: 400 });
    }
    if (jobTitle.length > 100) {
      return NextResponse.json({ error: 'Job title too long. Keep it under 100 characters.' }, { status: 400 });
    }

    const jobKey = normalizeJobTitle(jobTitle);

    // 1. Check cache first
    const supabase = getSupabase();
    const { data: cached } = await supabase
      .from('deadbyai_predictions')
      .select('job_title, days_remaining, confidence_score, roast, replaced_by, survival_tip')
      .eq('job_key', jobKey)
      .single();

    if (cached) {
      return NextResponse.json({
        jobTitle: cached.job_title,
        daysRemaining: cached.days_remaining,
        confidenceScore: cached.confidence_score,
        roast: cached.roast,
        replacedBy: cached.replaced_by,
        survivalTip: cached.survival_tip,
        cached: true,
      });
    }

    // 2. Not cached — generate with OpenAI
    const prompt = `You predict when AI will replace jobs. Your predictions must be grounded in real research and data.

JOB TITLE: "${jobTitle.trim()}"

Use these real-world benchmarks to calibrate your prediction:

**HIGH AUTOMATION RISK (60-365 days) — 80-97% confidence:**
Data entry, telemarketers, cashiers, bookkeepers, basic accounting, paralegals (doc review), radiologists (image reading), translators, transcriptionists, simple copywriting, customer support (tier 1), warehouse pickers, assembly line QA, insurance underwriters, tax preparers, loan officers

**MEDIUM RISK (365-800 days) — 65-85% confidence:**
Software engineers, graphic designers, journalists, marketing managers, financial analysts, HR recruiters, real estate agents, tutors, social media managers, truck drivers, pharmacists, lab technicians, architects (drafting), lawyers (research), mid-level management

**LOW RISK (800-1500 days) — 50-70% confidence:**
Surgeons, plumbers, electricians, therapists/psychologists, nurses (bedside), firefighters, police, kindergarten teachers, social workers, chefs (fine dining), politicians, judges, CEOs, priests/clergy, physical trainers, midwives, emergency responders

**Key factors:** Physical dexterity required, emotional intelligence needed, regulatory barriers, liability concerns, unpredictable environments, creative judgment, human trust requirements.

**ALREADY EXTINCT (0 days, 95-97% confidence):**
If the job is essentially already gone or nearly extinct (e.g., switchboard operator, video store clerk, typesetter, travel agent for booking flights, elevator operator, film projectionist, telegram messenger), set daysRemaining to 0 and make the roast past-tense — they're already dead.

Respond with ONLY this JSON:
{
  "daysRemaining": <number — use the ranges above. 0 = already replaced. Be specific, avoid round numbers like 500, 1000>,
  "confidenceScore": <number — higher for clearly automatable jobs, lower for ambiguous ones>,
  "roast": "<2-3 sentences, darkly funny, reference SPECIFIC real AI tools or companies (ChatGPT, Midjourney, Claude, Copilot, Waymo, Devin, Cursor, Sora, etc). Be savage but clever. No generic 'AI will replace you' — make it specific to THIS job. If daysRemaining is 0, write in past tense — this job is already dead.>",
  "replacedBy": "<a creative but plausible AI tool/product name. DO NOT use generic 'Bot 3000' or 'Something 3000' patterns. Instead use realistic product names mixing real companies with believable product names, e.g. 'Adobe Sensei Creative Suite', 'Intuit TurboTax AI', 'Waymo Fleet v4', 'OpenAI Codex Pro', 'Google MedPaLM Radiology'. Make it sound like a real product launch.>",
  "survivalTip": "<one sarcastic but oddly practical survival tip, dark humor>"
}`;

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a brutally honest, research-grounded AI job automation predictor with a dark sense of humor. Your predictions feel scarily accurate. Always respond with valid JSON only.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.85,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0].message.content;
    if (!responseText) {
      return NextResponse.json({ error: 'No prediction generated. Try again.' }, { status: 500 });
    }

    const prediction = JSON.parse(responseText);

    if (
      typeof prediction.daysRemaining !== 'number' ||
      typeof prediction.confidenceScore !== 'number' ||
      typeof prediction.roast !== 'string' ||
      typeof prediction.replacedBy !== 'string' ||
      typeof prediction.survivalTip !== 'string'
    ) {
      return NextResponse.json({ error: 'Bad prediction format. Try again.' }, { status: 500 });
    }

    // Clamp
    prediction.daysRemaining = Math.max(0, Math.min(1500, prediction.daysRemaining));
    prediction.confidenceScore = Math.max(45, Math.min(97, prediction.confidenceScore));

    // 3. Save to cache (fire-and-forget, don't block response)
    supabase.from('deadbyai_predictions').upsert({
      job_key: jobKey,
      job_title: jobTitle.trim(),
      days_remaining: prediction.daysRemaining,
      confidence_score: prediction.confidenceScore,
      roast: prediction.roast,
      replaced_by: prediction.replacedBy,
      survival_tip: prediction.survivalTip,
    }, { onConflict: 'job_key' }).then(() => {});

    return NextResponse.json({ jobTitle: jobTitle.trim(), ...prediction });

  } catch (error: unknown) {
    console.error('Prediction error:', error);
    
    const msg = error instanceof Error ? error.message : '';
    
    if (msg.includes('API key') || msg.includes('auth')) {
      return NextResponse.json({ error: 'API configuration error.' }, { status: 500 });
    }
    if (msg.includes('timeout') || msg.includes('ETIMEDOUT')) {
      return NextResponse.json({ error: 'AI is thinking too hard. Try again.' }, { status: 504 });
    }
    if (msg.includes('insufficient_quota')) {
      return NextResponse.json({ error: 'API credits exhausted. Contact the developer.' }, { status: 503 });
    }

    return NextResponse.json(
      { error: 'Failed to generate prediction. Please try again.' },
      { status: 500 }
    );
  }
}
