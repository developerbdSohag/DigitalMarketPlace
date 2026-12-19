import { Router } from "express";
import { z } from "zod";
import { collections } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError, asyncHandler } from "../../utils/errors.js";

const router = Router();

const recommendSchema = z.object({
  query: z.string().min(3, "Please enter at least 3 characters.").max(400),
});

interface AIResult {
  summary: string;
  recommendations: { productId: string; reason: string }[];
}

async function callGemini(prompt: string): Promise<AIResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new AppError(
      `AI recommendation service returned an error (${response.status}).`,
      502,
      "AI_UPSTREAM_ERROR"
    );
  }

  const json: any = await response.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!rawText) throw new AppError("AI service returned an empty response.", 502);
  return JSON.parse(rawText) as AIResult;
}

async function callOpenAI(prompt: string): Promise<AIResult> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are PixelMart's digital product discovery assistant. Always reply in valid JSON.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new AppError(
      `AI recommendation service returned an error (${response.status}).`,
      502,
      "AI_UPSTREAM_ERROR"
    );
  }

  const json: any = await response.json();
  const rawText = json?.choices?.[0]?.message?.content || "";
  if (!rawText) throw new AppError("AI service returned an empty response.", 502);
  return JSON.parse(rawText) as AIResult;
}

function smartKeywordMatch(query: string, catalog: any[]): AIResult {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  const scored = catalog
    .map((p) => {
      const hay = [
        p.name,
        p.categoryName || p.category,
        p.shortDescription,
        p.fileType,
        p.software,
        ...(p.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      let score = 0;
      const matched: string[] = [];
      for (const tok of tokens) {
        if (hay.includes(tok)) {
          score += p.name.toLowerCase().includes(tok) ? 4 : 2;
          matched.push(tok);
        }
      }
      // Subtle boost for rating & popularity
      score += (p.averageRating || 0) * 0.25 + Math.min((p.totalSales || 0) * 0.02, 2);

      // Parse budget hints like "under 50" or "$40"
      const budgetMatch = query.match(/(?:under|below|less than|<)\s*\$?(\d+)/i);
      if (budgetMatch) {
        const cap = Number(budgetMatch[1]);
        const effective =
          p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
        if (effective <= cap) score += 2;
        else score -= 3;
      }

      return { p, score, matched: Array.from(new Set(matched)) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return {
    summary: `Top catalog matches ranked for "${query}" based on asset category, format, pricing, and community ratings.`,
    recommendations: scored.map(({ p, matched }) => ({
      productId: p._id.toString(),
      reason:
        matched.length > 0
          ? `Matches "${matched.slice(0, 3).join(", ")}" — ${p.fileType} asset rated ${p.averageRating || "new"}★ with ${p.totalSales || 0} sales.`
          : `Highly rated ${p.categoryName || p.category} (${p.fileType}) in the PixelMart catalog.`,
    })),
  };
}

// POST /api/v1/ai/recommendations
router.post(
  "/recommendations",
  asyncHandler(async (req, res) => {
    const { query } = recommendSchema.parse(req.body);

    const catalog = await collections
      .products()
      .find(
        { status: "approved" },
        {
          projection: {
            name: 1,
            slug: 1,
            category: 1,
            categoryName: 1,
            shortDescription: 1,
            thumbnail: 1,
            price: 1,
            discountPrice: 1,
            tags: 1,
            fileType: 1,
            fileSize: 1,
            software: 1,
            sellerName: 1,
            sellerVerified: 1,
            averageRating: 1,
            totalSales: 1,
          },
        }
      )
      .sort({ totalSales: -1, averageRating: -1 })
      .limit(40)
      .toArray();

    if (catalog.length === 0) {
      return res.json({
        success: true,
        provider: "none",
        summary: "No approved products are currently available in the marketplace.",
        data: [],
      });
    }

    const compactCatalog = catalog.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      category: p.categoryName || p.category,
      price: p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price,
      fileType: p.fileType,
      software: p.software || "",
      tags: p.tags || [],
      rating: p.averageRating || 0,
      sales: p.totalSales || 0,
      summary: p.shortDescription,
    }));

    const prompt = `User request: "${query}"

Here is the real catalog of approved digital products on PixelMart (JSON):
${JSON.stringify(compactCatalog)}

Pick the 3 to 4 MOST relevant products strictly from the catalog above.
Return strictly valid JSON in this exact shape:
{
  "summary": "A crisp 1-2 sentence recommendation overview tailored to the user's request.",
  "recommendations": [
    { "productId": "<exact id from catalog>", "reason": "<concise 1-sentence reason why it fits>" }
  ]
}
Never invent product IDs.`;

    let aiResult: AIResult | null = null;
    let provider = "catalog-matcher";
    let warning: string | undefined;

    if (env.geminiApiKey) {
      try {
        aiResult = await callGemini(prompt);
        provider = "gemini";
      } catch (err) {
        warning = "Live Gemini API was temporarily unavailable; showing smart catalog matches.";
        console.warn("[AI] Gemini fallback:", (err as Error).message);
      }
    }

    if (!aiResult && env.openaiApiKey) {
      try {
        aiResult = await callOpenAI(prompt);
        provider = "openai";
      } catch (err) {
        warning = "Live OpenAI API was temporarily unavailable; showing smart catalog matches.";
        console.warn("[AI] OpenAI fallback:", (err as Error).message);
      }
    }

    if (!aiResult) {
      if (!env.geminiApiKey && !env.openaiApiKey) {
        warning =
          "AI provider API key not configured yet — showing intelligent catalog ranking. Set GEMINI_API_KEY on the backend to enable generative AI.";
      }
      aiResult = smartKeywordMatch(query, catalog);
    }

    const catalogMap = new Map(catalog.map((p) => [p._id.toString(), p]));
    const enriched = (aiResult.recommendations || [])
      .map((rec) => {
        const product = catalogMap.get(rec.productId);
        if (!product) return null;
        return {
          product: {
            ...product,
            id: product._id.toString(),
            _id: product._id.toString(),
            effectivePrice:
              typeof product.discountPrice === "number" &&
              product.discountPrice > 0 &&
              product.discountPrice < product.price
                ? product.discountPrice
                : product.price,
          },
          reason: rec.reason,
        };
      })
      .filter(Boolean);

    res.json({
      success: true,
      provider,
      warning,
      summary: aiResult.summary,
      data: enriched,
    });
  })
);

export default router;
