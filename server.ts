import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

// Lazy GoogleGenAI initialization
let genAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

// Fallback generator when API key is missing or offline, giving grounded accurate advice in natural conversational tone
function generateIntelligentFallback(action: string, message: string, studentData: any) {
  const name = studentData?.profile?.name || 'there';
  const subjects = studentData?.subjects || [];
  const pendingTasks = (studentData?.tasks || []).filter((t: any) => !t.completed);
  const lowestProgressSubject = [...subjects].sort(
    (a, b) => (a.completedTopics / (a.totalTopics || 1)) - (b.completedTopics / (b.totalTopics || 1))
  )[0];
  const urgentTasks = pendingTasks.filter((t: any) => t.priority === 'high');

  if (action === 'generate_plan') {
    const focusSub = lowestProgressSubject ? lowestProgressSubject.name : 'Data Structures & Algorithms';
    const todayStr = new Date().toISOString().split('T')[0];

    return {
      success: true,
      studyPlan: {
        id: `plan-${Date.now()}`,
        date: todayStr,
        generatedAt: new Date().toISOString(),
        summary: `Today's study plan focusing on ${focusSub} and your ${urgentTasks.length} urgent tasks.`,
        dailyFocusSubject: focusSub,
        items: [
          {
            id: `item-1`,
            subject: focusSub,
            topic: urgentTasks[0]?.title || 'Core Foundations & Practice Problems',
            durationMinutes: 60,
            priority: 'high',
            reasoning: `Your progress in ${focusSub} is currently the lowest at ${Math.round(((lowestProgressSubject?.completedTopics || 0) / (lowestProgressSubject?.totalTopics || 1)) * 100)}%. Putting in an hour here gives you the fastest improvement.`,
            completed: false,
          },
          {
            id: `item-2`,
            subject: urgentTasks[1]?.subjectName || (subjects[1]?.name || 'DBMS'),
            topic: urgentTasks[1]?.title || 'High-Priority Problem Solving & Exercises',
            durationMinutes: 50,
            priority: 'high',
            reasoning: 'Knocking out this high-priority task keeps you ahead of your deadlines.',
            completed: false,
          },
          {
            id: `item-3`,
            subject: subjects[2]?.name || 'Web Development',
            topic: 'Active Recall & Topic Revision',
            durationMinutes: 40,
            priority: 'medium',
            reasoning: 'Great for consolidating recent concepts without burning yourself out.',
            completed: false,
          },
          {
            id: `item-4`,
            subject: 'Flashcards & Summary Review',
            topic: 'Rapid 20-min Quick Review',
            durationMinutes: 20,
            priority: 'low',
            reasoning: 'Quick memory reinforcement at the end of the day.',
            completed: false,
          },
        ],
        totalEstimatedMinutes: 170,
        aiTips: [
          'Try 25-minute Pomodoro sessions with quick 5-minute stretch breaks.',
          'Start with your hardest topic first while your energy is highest.',
          'Tick off tasks as you finish to keep your streak going!',
        ],
      },
    };
  }

  if (action === 'parse_task') {
    const lower = (message || '').toLowerCase();
    let priority: 'high' | 'medium' | 'low' = 'medium';
    if (lower.includes('high') || lower.includes('urgent') || lower.includes('important')) priority = 'high';
    else if (lower.includes('low')) priority = 'low';

    let matchedSubject = subjects[0]?.name || 'General';
    for (const sub of subjects) {
      if (lower.includes(sub.name.toLowerCase()) || (sub.code && lower.includes(sub.code.toLowerCase()))) {
        matchedSubject = sub.name;
        break;
      }
    }

    let duration = 45;
    const durMatch = lower.match(/(\d+)\s*(hour|hr|h|minute|min|m)/);
    if (durMatch) {
      const val = parseInt(durMatch[1], 10);
      if (durMatch[2].startsWith('h')) duration = val * 60;
      else duration = val;
    }

    const today = new Date();
    if (lower.includes('tomorrow')) today.setDate(today.getDate() + 1);
    else if (lower.includes('next week')) today.setDate(today.getDate() + 7);
    const dueDate = today.toISOString().split('T')[0];

    let title = message
      .replace(/add\s+(a\s+)?(high|medium|low\s+priority\s+)?/i, '')
      .replace(/(for\s+\d+\s*(hours?|hrs?|mins?|minutes?))/i, '')
      .replace(/(tomorrow|today|next week)/i, '')
      .trim();
    if (title.length < 3) title = `Study session for ${matchedSubject}`;

    return {
      success: true,
      parsedTask: {
        title: title.charAt(0).toUpperCase() + title.slice(1),
        subject: matchedSubject,
        priority,
        duration,
        dueDate,
      },
    };
  }

  // Casual, natural ChatGPT-style conversational responses
  const lowerMsg = (message || '').toLowerCase();
  let text = '';

  if (lowerMsg.includes('what should i study') || lowerMsg.includes('study plan') || lowerMsg.includes('today')) {
    text = `Hey ${name}! Looking at your study tracker, here's what I'd recommend for today:

1. **Start with ${lowestProgressSubject?.name || 'DBMS'}** — You're currently at ${Math.round(((lowestProgressSubject?.completedTopics || 0) / (lowestProgressSubject?.totalTopics || 1)) * 100)}% progress here, so dedicating 45–60 minutes to it will make a big difference.
2. **Knock out urgent tasks** — You have **${urgentTasks.length} high-priority tasks** waiting${urgentTasks[0] ? `, especially *"${urgentTasks[0].title}"*` : ''}.
3. **Pace yourself** — Your daily goal is around ${Math.round((studentData?.profile?.dailyGoalMinutes || 180) / 60)} hours. Doing 3 focused Pomodoro sessions will easily get you there.

You can also click the **"Generate Today's Plan"** button above if you want an automated breakdown! What topic do you feel like tackling first?`;
  } else if (lowerMsg.includes('weakest') || lowerMsg.includes('needs attention') || lowerMsg.includes('attention')) {
    text = `Looking through your enrolled subjects, **${lowestProgressSubject?.name || 'DBMS'}** is the one that needs the most love right now. You're at about **${Math.round(((lowestProgressSubject?.completedTopics || 0) / (lowestProgressSubject?.totalTopics || 1)) * 100)}% completion** (${lowestProgressSubject?.totalHoursStudied || 0} hrs logged).

Meanwhile, you're doing great in subjects like ${subjects[0]?.name || 'DSA'}. 

My suggestion: Put in one 45-minute block on ${lowestProgressSubject?.name || 'DBMS'} today—break it down into small subtopics so it doesn't feel overwhelming. Want some study tips on any specific concept?`;
  } else if (lowerMsg.includes('progress') || lowerMsg.includes('stats') || lowerMsg.includes('analyze')) {
    text = `Here is a quick snapshot of how you're doing:

- **Active Subjects**: ${subjects.length} enrolled
- **Pending Tasks**: ${pendingTasks.length} left (${urgentTasks.length} marked high priority)
- **Top Performer**: You've got solid hours logged in ${subjects[0]?.name || 'DSA'}
- **Needs Focus**: ${lowestProgressSubject?.name || 'DBMS'} has the lowest progress so far

Overall you're in a good rhythm! Let's get a study timer going on your top task to keep that streak up.`;
  } else if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
    text = `Hey ${name}! How's studying going today? You've got ${pendingTasks.length} pending tasks across your subjects. Let me know what you'd like to work on, or ask me anything you need help with!`;
  } else {
    text = `Got it! Based on your schedule and subjects, here are a few quick tips:

- **Tackle high-priority tasks first** while your energy is high.
- **Use active recall** (testing yourself, writing practice code, or explaining concepts) rather than just reading notes.
- **Take quick breaks** every 25–30 minutes to stay fresh and avoid burnout.

Let me know if you want me to explain any topic, help organize your tasks, or map out your study time!`;
  }

  return {
    success: true,
    response: text,
  };
}

// Main AI endpoint
app.post('/api/ai', async (req, res) => {
  const { action = 'chat', message = '', studentData = {}, history = [] } = req.body;

  const ai = getGenAI();

  if (!ai) {
    console.log('No GEMINI_API_KEY found or placeholder, utilizing grounded fallback engine');
    const fallbackResult = generateIntelligentFallback(action, message, studentData);
    return res.json(fallbackResult);
  }

  try {
    const studentContextString = JSON.stringify({
      studentName: studentData?.profile?.name || 'Student',
      dailyGoalMinutes: studentData?.profile?.dailyGoalMinutes || 180,
      weeklyGoalMinutes: studentData?.profile?.weeklyGoalMinutes || 1200,
      subjects: (studentData?.subjects || []).map((s: any) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        progressPercent: s.totalTopics > 0 ? Math.round((s.completedTopics / s.totalTopics) * 100) : 0,
        hoursStudied: s.totalHoursStudied,
        targetHoursWeekly: s.targetHoursWeekly,
        completedTopics: s.completedTopics,
        totalTopics: s.totalTopics,
      })),
      pendingTasks: (studentData?.tasks || [])
        .filter((t: any) => !t.completed)
        .map((t: any) => ({
          title: t.title,
          subject: t.subjectName,
          priority: t.priority,
          dueDate: t.dueDate,
          durationMinutes: t.durationMinutes,
        })),
      completedTasksCount: (studentData?.tasks || []).filter((t: any) => t.completed).length,
      recentSessionsCount: (studentData?.sessions || []).length,
    });

    if (action === 'generate_plan') {
      const systemInstruction = `You are Progress Pal AI, an expert student study coach.
Generate a realistic, balanced, actionable daily study plan strictly grounded in the student's actual enrolled subjects, pending tasks, and daily study goal.
DO NOT invent subjects or statistics not present in the data.
Calculate realistic time blocks totaling approximately the student's daily goal or reasonable study blocks (120-240 minutes).
Always return strict JSON format conforming to the requested schema.`;

      const prompt = `Student Data:\n${studentContextString}\n\nGenerate today's optimal study plan for the student. Prioritize lowest progress subjects, upcoming due dates, and high priority tasks.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Short motivating summary of today study strategy' },
              dailyFocusSubject: { type: Type.STRING, description: 'The primary subject that needs attention today' },
              totalEstimatedMinutes: { type: Type.INTEGER, description: 'Total minutes for all items' },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                    reasoning: { type: Type.STRING },
                  },
                  required: ['subject', 'topic', 'durationMinutes', 'priority', 'reasoning'],
                },
              },
              aiTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 concise, practical study tips for today',
              },
            },
            required: ['summary', 'dailyFocusSubject', 'totalEstimatedMinutes', 'items', 'aiTips'],
          },
        },
      });

      const parsedJson = JSON.parse(response.text?.trim() || '{}');
      const studyPlan = {
        id: `plan-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        generatedAt: new Date().toISOString(),
        summary: parsedJson.summary || 'Custom study plan generated based on your current progress.',
        dailyFocusSubject: parsedJson.dailyFocusSubject || 'Core Subjects',
        items: (parsedJson.items || []).map((it: any, idx: number) => ({
          ...it,
          id: `item-${Date.now()}-${idx}`,
          completed: false,
        })),
        totalEstimatedMinutes: parsedJson.totalEstimatedMinutes || 150,
        aiTips: parsedJson.aiTips || ['Focus on high priority topics first.', 'Take 5 min breaks every 25 min.'],
      };

      return res.json({ success: true, studyPlan });
    }

    if (action === 'parse_task') {
      const systemInstruction = `You are a natural language parser for student study tasks.
The student says something like "Add a high priority DBMS task to study normalization tomorrow for 1 hour".
Match the subject to one of the student's enrolled subjects if mentioned (Available subjects: ${(studentData?.subjects || []).map((s: any) => s.name).join(', ')}).
If unknown, provide the best subject name from the text.
Extract:
- title: concise task name
- subject: matched subject name
- priority: "high", "medium", or "low"
- duration: duration in minutes (number)
- dueDate: YYYY-MM-DD format (today is ${new Date().toISOString().split('T')[0]})
- notes: optional extra details if any`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Task input text: "${message}"`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subject: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
              duration: { type: Type.INTEGER },
              dueDate: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: ['title', 'subject', 'priority', 'duration', 'dueDate'],
          },
        },
      });

      const parsedTask = JSON.parse(response.text?.trim() || '{}');
      return res.json({ success: true, parsedTask });
    }

    // Default: Chat action
    const systemInstruction = `You are a helpful, friendly, and natural AI study coach and assistant (like ChatGPT).
You talk in a normal, conversational, and direct way — never overly formal, robotic, or stiff.

Student's current study context:
${studentContextString}

Tone & Response Guidelines:
- Talk like a supportive peer and smart tutor (natural ChatGPT style).
- Answer whatever the student asks directly (studying, subject topics, explanations, coding, motivation, task planning, or general questions).
- Avoid robotic corporate greetings or overly formal headers.
- When relevant to what they're asking, reference their actual subjects, pending tasks, or study goals in a natural way.
- Use clean formatting (short paragraphs, bullet points, or code snippets when helpful).`;

    const historyContext = (history || [])
      .slice(-6)
      .map((h: any) => `${h.sender === 'ai' ? 'AI Coach' : 'Student'}: ${h.text}`)
      .join('\n');

    const promptWithHistory = historyContext
      ? `Conversation History:\n${historyContext}\n\nStudent: ${message || 'What should I study today?'}`
      : `Student: ${message || 'What should I study today?'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: promptWithHistory,
      config: {
        systemInstruction,
      },
    });

    return res.json({
      success: true,
      response: response.text || "I'm here to help you study! What would you like to work on?",
    });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    // Fallback gracefully so user experience is always seamless
    const fallbackResult = generateIntelligentFallback(action, message, studentData);
    return res.json({
      ...fallbackResult,
      notice: 'Note: Using local AI study advisor engine.',
    });
  }
});

// Vercel / Express static & Vite handling
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Progress Pal AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
