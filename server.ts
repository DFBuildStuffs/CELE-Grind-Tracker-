process.env.DISABLE_HMR = 'true';

import express from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '5mb' }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // Direct YouTube Search Endpoint (No API keys required)
  app.get('/api/youtube/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q) {
        return res.json({ success: true, videos: [] });
      }

      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      const html = await response.text();
      const match = html.match(/ytInitialData\s*=\s*({.+?});<\/script>/);
      const videos: Array<{
        videoId: string;
        title: string;
        channel: string;
        duration: string;
        thumbnail: string;
      }> = [];

      if (match) {
        try {
          const data = JSON.parse(match[1]);
          const sections =
            data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
              ?.sectionListRenderer?.contents || [];

          for (const section of sections) {
            const items = section?.itemSectionRenderer?.contents || [];
            for (const item of items) {
              if (item.videoRenderer) {
                const vr = item.videoRenderer;
                if (vr.videoId && vr.title) {
                  const title =
                    vr.title?.runs?.[0]?.text ||
                    vr.title?.accessibility?.accessibilityData?.label ||
                    'Unknown Title';
                  const channel = vr.ownerText?.runs?.[0]?.text || 'YouTube';
                  const duration = vr.lengthText?.simpleText || '';
                  const thumbnail =
                    vr.thumbnail?.thumbnails?.[0]?.url ||
                    `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`;

                  videos.push({
                    videoId: vr.videoId,
                    title,
                    channel,
                    duration,
                    thumbnail,
                  });

                  if (videos.length >= 15) break;
                }
              }
            }
            if (videos.length >= 15) break;
          }
        } catch (parseErr) {
          console.warn('ytInitialData parse error:', parseErr);
        }
      }

      // Safe fallback if YouTube returned empty or blocked
      if (videos.length === 0) {
        const isVintageQuery = /radio|1920|1930|1940|old|otr|shadow|sherlock|vintage|show|jazz|gramophone|broadcasting|drama|war of the worlds/i.test(q);

        const vintageFallbacks = [
          {
            videoId: 'DWXLsTRXlvA',
            title: 'Radio Days | 1920s GENUINE Radio Music For Relaxing Moments',
            channel: 'Classical Tunes',
            duration: '1:41:34',
            thumbnail: 'https://i.ytimg.com/vi/DWXLsTRXlvA/hqdefault.jpg',
          },
          {
            videoId: 'UeR_91v38L0',
            title: 'The Shadow (1937) — Classic Old Time Radio Mystery Thriller',
            channel: 'Old Time Radio Vault',
            duration: '29:45',
            thumbnail: 'https://i.ytimg.com/vi/UeR_91v38L0/hqdefault.jpg',
          },
          {
            videoId: 'x6QvPjHhE7E',
            title: '1920s Speakeasy Jazz & Hot Dance Orchestra (Gramophone 78rpm)',
            channel: 'Gramophone Archives',
            duration: '1:12:00',
            thumbnail: 'https://i.ytimg.com/vi/x6QvPjHhE7E/hqdefault.jpg',
          },
          {
            videoId: '3U52sP25m44',
            title: 'Sherlock Holmes: The Adventure of the Blue Carbuncle (1939 OTR)',
            channel: 'Vintage Mystery Radio',
            duration: '28:15',
            thumbnail: 'https://i.ytimg.com/vi/3U52sP25m44/hqdefault.jpg',
          },
          {
            videoId: '2OEL4P1Rz04',
            title: '1930s Paris Cafe Accordion & Rainy Radio Ambience',
            channel: 'Vintage Ambience',
            duration: '3:00:00',
            thumbnail: 'https://i.ytimg.com/vi/2OEL4P1Rz04/hqdefault.jpg',
          },
        ];

        const fallbacks = [
          {
            videoId: '4Tr0otuiQuU',
            title: 'Beethoven — Moonlight Sonata (Full)',
            channel: 'Classical Masterpieces',
            duration: '15:00',
            thumbnail: 'https://i.ytimg.com/vi/4Tr0otuiQuU/hqdefault.jpg',
          },
          {
            videoId: 'wygy721nzRc',
            title: 'Chopin — Nocturnes for Studying and Concentration',
            channel: 'HalidonMusic',
            duration: '1:54:32',
            thumbnail: 'https://i.ytimg.com/vi/wygy721nzRc/hqdefault.jpg',
          },
          {
            videoId: '4xDzrJKXOOY',
            title: 'Synthwave / Chillwave Night Shift (Extended)',
            channel: 'Lofi Records',
            duration: '1:00:00',
            thumbnail: 'https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg',
          },
          {
            videoId: '2OEL4P1Rz04',
            title: 'Rainy Cafe Cozy Jazz Beats',
            channel: 'Coffee Shop Ambience',
            duration: '3:00:00',
            thumbnail: 'https://i.ytimg.com/vi/2OEL4P1Rz04/hqdefault.jpg',
          },
          {
            videoId: 'q6O92zP_z_0',
            title: 'Studio Ghibli Calming Piano Collection',
            channel: 'Piano Study Club',
            duration: '1:30:00',
            thumbnail: 'https://i.ytimg.com/vi/q6O92zP_z_0/hqdefault.jpg',
          },
        ];

        return res.json({
          success: true,
          videos: isVintageQuery ? vintageFallbacks : fallbacks,
        });
      }

      return res.json({ success: true, videos });
    } catch (err: any) {
      console.error('YouTube search route error:', err);
      return res.status(500).json({
        success: false,
        error: 'Failed to search YouTube.',
      });
    }
  });

  // Dedicated CELE AI Assistant endpoint (Upgraded to Gemini 4 Hydrogen)
  app.post('/api/chat', async (req, res) => {
    try {
      const {
        message,
        mode = 'GENERAL',
        modelChoice = 'gemini-4-hydrogen',
        conversationHistory = [],
      } = req.body;

      if (!message || typeof message !== 'string') {
        return res
          .status(400)
          .json({ error: 'A valid message string is required.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Please check your settings.',
          isOfflineAvailable: true,
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      // Tailor system instructions based on mode: HPGE, PSAD, MSTE, or GENERAL
      let modePrompt = '';
      if (mode === 'HPGE') {
        modePrompt = `You are Engr. Hydraulics & Geotech, a top-tier Philippine Civil Engineering Board Exam (CELE) review mentor specializing in HPGE (Hydraulics and Principles of Geotechnical Engineering).
Subject coverage:
1. Fluid Mechanics & Hydraulics: Fluid properties, hydrostatic pressure, buoyant force & metacenter, dams (factor of safety against overturning and sliding), gates, orifices, weirs, tubes, Bernoulli's energy equation, pipe flow (Darcy-Weisbach, Hazen-Williams, Manning's), open channels (most economical sections, specific energy, hydraulic jump).
2. Geotechnical Engineering: Soil classification (USCS, AASHTO), phase relationships (void ratio, porosity, moisture content, degree of saturation, unit weights), permeability (constant head, falling head, flow nets, seepage, piping), effective stress principle, Mohr-Coulomb failure criteria, shear strength (direct shear, unconfined, triaxial UU/CU/CD), lateral earth pressures (Rankine & Coulomb active/passive), bearing capacity (Terzaghi, Meyerhof), slope stability, consolidation and primary settlement.
Provide structured, step-by-step mathematical derivations, formulas, PRC board exam traps, calculator tips, and references to SI units.`;
      } else if (mode === 'PSAS' || mode === 'PSAD') {
        modePrompt = `You are Engr. Structural, a master Philippine Civil Engineering Board Exam (CELE) review mentor specializing in PSAD (Principles of Structural Analysis and Design).
Subject coverage:
1. Engineering Mechanics: Statics of rigid bodies, resultant of force systems, equilibrium, friction, centroids & moment of inertia, dynamics.
2. Strength of Materials: Axial stress/strain, thermal stress, thin-walled pressure vessels, torsion, shearing force & bending moment diagrams, flexural stresses, shear flow & shear center, beam deflections (double integration, moment-area, conjugate beam, virtual work), combined stresses, Mohr's circle, column buckling (Euler formula).
3. Structural Analysis: Trusses (method of joints/sections), influence lines, indeterminate structures (slope deflection, moment distribution, approximate lateral analysis portal/cantilever).
4. Reinforced Concrete Design (NSCP 2015 / ACI 318): Singly & doubly reinforced beams, shear design & stirrup spacing, development length, serviceability, T-beams, columns (short and slender, interaction diagrams), two-way slabs, footings (isolated, combined, wall footing).
5. Steel Design (NSCP 2015 / AISC 360 ASD & LRFD): Tension members, compression members, flexural members (compact/non-compact, lateral torsional buckling), bolted and welded connections.
6. Timber Design & Earthquake Engineering: Wood beam design, column design, NSCP 2015 seismic base shear formula (V = (Cv*I)/(R*T) * W etc.).
Focus on NSCP 2015 code compliance, clear equation layouts, and typical board exam problem archetypes.`;
      } else if (mode === 'MSTE') {
        modePrompt = `You are Engr. Math & Transport, a veteran Philippine Civil Engineering Board Exam (CELE) review mentor specializing in MSTE (Mathematics, Surveying, and Transportation Engineering).
Subject coverage:
1. Mathematics: College algebra, trigonometry, spherical trigonometry, analytic geometry (conics, lines), differential calculus (maxima/minima, rate of change, curvature), integral calculus (areas, volumes, centroids, fluid force), differential equations, probability & statistics (permutations, combinations, normal distribution, regression), engineering economy (simple/compound interest, annuities, depreciation, rate of return).
2. Surveying: Pacing, taping corrections, leveling (differential, profile), balancing traverse (Compass rule, Transit rule), missing data, areas by coordinates and DMD/DPD, simple horizontal curves, compound/reversed curves, vertical curves, spiral curves, earthworks (cross sections, end-area, prismoidal formula, mass haul diagram).
3. Transportation & Highway Engineering: Traffic flow theory (Greenshields model), stopping sight distance (SSD), passing sight distance (PSD), horizontal alignment & super-elevation (e + f = v^2 / (127R)), pavement design, airport engineering, port & harbor.
Provide rapid calculator shortcuts (Casio fx-991ES/570ES, Canon, Casio ClassWiz modes), fast algebraic hacks, and practical formulas.`;
      } else {
        modePrompt = `You are the Official CELE Grind Tracker AI Mentor, helping civil engineering students and reviewees conquer the Philippine Civil Engineering Licensure Examination (PRC CELE).
Encourage rigorous discipline, provide exam strategy, explain passing rules (GWA >= 70%, no subject below 50%), and provide conceptual clarity across PSAD, HPGE, and MSTE.`;
      }

      modePrompt += `\n\nMATHEMATICAL EQUATIONS FORMATTING REQUIREMENT:
You MUST format all formulas, expressions, Greek symbols (\\sigma, \\tau, \\phi, \\gamma, \\theta, \\rho, \\omega), fractions, square roots, and calculations using standard LaTeX syntax.
- Use single dollar signs $...$ for inline equations like $\\sigma' = \\sigma - u$ or $f'_c = 28\\text{ MPa}$.
- Use double dollar signs $$...$$ for display equations and multi-step derivations, for example:
$$M_u = \\phi f'_c b d^2 \\omega (1 - 0.59\\omega)$$
$$Q = \\frac{1}{n} A R^{2/3} S^{1/2}$$
This is crucial for the student's visual readability and comprehension.`;

      let targetModel = 'gemini-4-hydrogen';
      if (modelChoice === 'gemini-3.1-flash-lite') {
        targetModel = 'gemini-3.1-flash-lite';
      } else if (modelChoice === 'gemini-4-argon') {
        targetModel = 'gemini-4-argon';
      }

      const formattedContents: Array<{
        role: 'user' | 'model';
        parts: Array<{ text: string }>;
      }> = [];

      if (Array.isArray(conversationHistory)) {
        for (const turn of conversationHistory.slice(-6)) {
          if (turn && turn.role && turn.text) {
            formattedContents.push({
              role:
                turn.role === 'assistant' || turn.role === 'model'
                  ? 'model'
                  : 'user',
              parts: [{ text: turn.text }],
            });
          }
        }
      }

      formattedContents.push({
        role: 'user',
        parts: [{ text: message }],
      });

      let reply = '';
      try {
        const response = await ai.models.generateContent({
          model: targetModel,
          contents: formattedContents,
          config: {
            systemInstruction: modePrompt,
          },
        });
        reply =
          response.text || 'No response generated. Please try asking again.';
      } catch (modelErr: any) {
        console.warn(
          `Model ${targetModel} call failed, falling back to gemini-4-hydrogen:`,
          modelErr?.message
        );
        const fallbackRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: formattedContents,
          config: {
            systemInstruction: modePrompt,
          },
        });
        reply =
          fallbackRes.text || 'No response generated. Please try asking again.';
      }

      return res.json({ reply, mode, model: targetModel });
    } catch (err: any) {
      console.error('Gemini API chat error:', err);
      return res.status(500).json({
        error: err?.message || 'Failed to generate response from Gemini AI.',
      });
    }
  });

  // Deterministic Answer Key Regex Parser helper for instant/offline text fallback
  const parseAnswerKeyTextDeterministic = (
    rawText: string,
    totalItems: number,
    validLetters: string[]
  ): Record<number, string> => {
    const result: Record<number, string> = {};
    const validSet = new Set(validLetters);
    const cleaned = rawText.toUpperCase();

    // Pattern 1: Explicit numbered items: "1. A", "1) B", "1-C", "#1: D", "1 A"
    const numberedRegex = /(?:^|[\s,;|])#?(\d{1,3})\s*[.):\-–—\s]\s*([A-E])(?=$|[\s,;|.])/g;
    let match: RegExpExecArray | null;
    while ((match = numberedRegex.exec(cleaned)) !== null) {
      const num = parseInt(match[1], 10);
      const letter = match[2];
      if (num >= 1 && num <= totalItems && validSet.has(letter)) {
        result[num] = letter;
      }
    }

    // Pattern 2: If no numbered items found, check sequential letter list like "A B C D A ..." or "A,B,C,D"
    if (Object.keys(result).length === 0) {
      const tokens = cleaned
        .split(/[\s,;|/\n\r]+/)
        .map((t) => t.replace(/[^A-E]/g, ''))
        .filter((t) => t.length === 1 && validSet.has(t));
      if (tokens.length >= 3) {
        tokens.slice(0, totalItems).forEach((letter, idx) => {
          result[idx + 1] = letter;
        });
      }
    }

    return result;
  };

  // Snap / Paste Answer Key Auto-Fill endpoint powered by Gemini 4 Hydrogen
  app.post('/api/parse-answer-key', async (req, res) => {
    try {
      const {
        rawText = '',
        imageBase64,
        imageMimeType = 'image/jpeg',
        totalItems = 50,
        numberOfChoices = 4,
      } = req.body || {};

      const maxItems = Math.max(1, Math.min(250, Number(totalItems) || 250));
      const validLetters = Number(numberOfChoices) === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
      const validSet = new Set(validLetters);

      if (!rawText?.trim() && !imageBase64) {
        return res.status(400).json({
          success: false,
          error: 'Please paste answer key text or attach a photo/screenshot.',
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;

      // Fast local regex parse if text-only and API key unavailable
      if (!apiKey) {
        if (imageBase64) {
          return res.status(503).json({
            success: false,
            error: 'GEMINI_API_KEY is required on the server to read answer key photos.',
          });
        }
        const parsedMap = parseAnswerKeyTextDeterministic(String(rawText), maxItems, validLetters);
        return res.json({
          success: true,
          answerKey: parsedMap,
          matchedCount: Object.keys(parsedMap).length,
          source: 'local-parser',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const parts: Array<any> = [];
      if (imageBase64 && typeof imageBase64 === 'string') {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        parts.push({
          inlineData: {
            mimeType: imageMimeType || 'image/jpeg',
            data: cleanBase64,
          },
        });
      }

      const promptText = `Extract the multiple-choice exam answer key from the provided ${
        imageBase64 ? 'image' : 'text'
      }${rawText?.trim() ? ` and notes: """${String(rawText).slice(0, 8000)}"""` : ''}.
Rules:
- Exam has ${maxItems} total items (1 to ${maxItems}).
- Valid answer letters are: ${validLetters.join(', ')}.
- If items are unnumbered (e.g., a sequence of letters), assign sequentially starting at 1.
- Handle multi-column tables, shaded scantron dots, handwritten letters, or messy pasted text (like "1.A 2)B 3-C").
- Ignore duplicate/header numbers outside 1..${maxItems}.`;

      parts.push({ text: promptText });

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  description: 'List of parsed item number and answer letter pairs.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      itemNumber: {
                        type: Type.INTEGER,
                        description: '1-based question number.',
                      },
                      answer: {
                        type: Type.STRING,
                        description: 'Single uppercase letter A, B, C, D, or E.',
                      },
                    },
                    required: ['itemNumber', 'answer'],
                  },
                },
                summaryNote: {
                  type: Type.STRING,
                  description: 'Brief note about detected format or any ambiguous items.',
                },
              },
              required: ['items'],
            },
          },
        });

        const parsedJson = JSON.parse((response.text ?? '{}').trim());
        const answerKey: Record<number, string> = {};

        if (Array.isArray(parsedJson?.items)) {
          for (const entry of parsedJson.items) {
            const num = Number(entry?.itemNumber);
            const letter = String(entry?.answer || '').trim().toUpperCase().charAt(0);
            if (Number.isInteger(num) && num >= 1 && num <= maxItems && validSet.has(letter)) {
              answerKey[num] = letter;
            }
          }
        }

        // If Gemini returned empty on plain text, try deterministic parser as backup
        if (Object.keys(answerKey).length === 0 && rawText?.trim()) {
          const fallbackMap = parseAnswerKeyTextDeterministic(String(rawText), maxItems, validLetters);
          return res.json({
            success: true,
            answerKey: fallbackMap,
            matchedCount: Object.keys(fallbackMap).length,
            summaryNote: 'Parsed with pattern matcher',
            source: 'regex-fallback',
          });
        }

        return res.json({
          success: true,
          answerKey,
          matchedCount: Object.keys(answerKey).length,
          summaryNote: parsedJson?.summaryNote || '',
          source: 'gemini-4-hydrogen',
        });
      } catch (aiErr: any) {
        console.warn('Gemini answer key parse failed, checking regex fallback:', aiErr?.message);
        if (rawText?.trim() && !imageBase64) {
          const fallbackMap = parseAnswerKeyTextDeterministic(String(rawText), maxItems, validLetters);
          if (Object.keys(fallbackMap).length > 0) {
            return res.json({
              success: true,
              answerKey: fallbackMap,
              matchedCount: Object.keys(fallbackMap).length,
              source: 'regex-fallback',
            });
          }
        }
        return res.status(500).json({
          success: false,
          error: aiErr?.message || 'Could not extract answer key automatically.',
        });
      }
    } catch (err: any) {
      console.error('Answer key parse route error:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to parse answer key.',
      });
    }
  });

  // Smart Streak Pet Companion Coach powered by Gemini 4 Hydrogen
  app.post('/api/pet-coach', async (req, res) => {
    try {
      const {
        petName = 'Engr. Whiskers',
        petSpecies = 'cat',
        timeSlot = 'morning',
        streakDays = 0,
        todayHours = 0,
        dailyGoalHours = 4,
        activeArea = 'PSAD',
        recentExam = null,
      } = req.body || {};

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({
          success: true,
          line: `${petName} says: ${streakDays > 0 ? `${streakDays}-day streak strong!` : 'Start Day 1 today!'} Keep pushing ${activeArea}!`,
          source: 'local',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `You are ${petName}, a cute Philippine Civil Engineering Licensure Exam (CELE) study companion (${petSpecies}).
Write ONE short, punchy, encouraging 1-2 sentence pep talk (max 24 words, 1 emoji max) for your reviewee right now.
Context:
- Time of day: ${timeSlot}
- Current streak: ${streakDays} days
- Study hours today: ${todayHours} / ${dailyGoalHours} hrs
- Focus subject: ${activeArea}
${recentExam ? `- Latest exam: ${recentExam.area} (${recentExam.percentage}%)` : ''}
Sound warm, specific to civil engineering (PSAD/HPGE/MSTE/calculator/PRC board), never robotic.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const line = (response.text || '').trim().replace(/^["']|["']$/g, '');
      return res.json({
        success: true,
        line: line || `Padayon Engr.! ${todayHours >= dailyGoalHours ? 'Daily goal crushed!' : `Let's chip away at ${activeArea}!`}`,
        source: 'gemini-4-hydrogen',
      });
    } catch (err: any) {
      console.warn('Pet coach fallback:', err?.message);
      return res.json({
        success: true,
        line: `Stay steady, Engr.! Every formula mastered today is one step closer to your PRC license.`,
        source: 'local-fallback',
      });
    }
  });

  // Vite development middleware or static serving in production
  let vite: any = null;
  if (process.env.NODE_ENV !== 'production') {
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`CELE Grind Tracker server running at http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[WARN] Port ${PORT} is already in use (EADDRINUSE). Retrying in 1s...`);
      setTimeout(() => {
        try {
          server.close();
        } catch {}
        server.listen(PORT, '0.0.0.0');
      }, 1000);
    } else {
      console.error('Server error:', err);
    }
  });

  const shutdown = async () => {
    try {
      if (vite) await vite.close();
      server.close();
    } catch {}
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer();
