import { GoogleGenAI, Type } from '@google/genai';

// Vercel serverless API handler
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action = 'chat', message = '', studentData = {} } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    // Intelligent fallback for Vercel demo if key is unconfigured
    const name = studentData?.profile?.name || 'Student';
    const subjects = studentData?.subjects || [];
    const pendingTasks = (studentData?.tasks || []).filter((t: any) => !t.completed);
    const lowest = [...subjects].sort(
      (a, b) => (a.completedTopics / (a.totalTopics || 1)) - (b.completedTopics / (b.totalTopics || 1))
    )[0];

    if (action === 'generate_plan') {
      const focusSub = lowest ? lowest.name : 'Data Structures & Algorithms';
      return res.status(200).json({
        success: true,
        studyPlan: {
          id: `plan-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          generatedAt: new Date().toISOString(),
          summary: `Study plan tailored to ${name}'s current progress, prioritizing ${focusSub}.`,
          dailyFocusSubject: focusSub,
          items: [
            {
              id: 'item-1',
              subject: focusSub,
              topic: 'Core Foundations & Practice Problems',
              durationMinutes: 60,
              priority: 'high',
              reasoning: `Your progress in ${focusSub} is lowest. Immediate focus here yields high payoff.`,
              completed: false,
            },
            {
              id: 'item-2',
              subject: subjects[1]?.name || 'DBMS',
              topic: 'Problem Solving & Exercises',
              durationMinutes: 50,
              priority: 'high',
              reasoning: 'Critical high-priority task scheduled to maintain momentum.',
              completed: false,
            },
          ],
          totalEstimatedMinutes: 110,
          aiTips: ['Use 25-minute Pomodoro sessions.', 'Take 5 min breaks.'],
        },
      });
    }

    if (action === 'parse_task') {
      return res.status(200).json({
        success: true,
        parsedTask: {
          title: message.replace(/add\s+(a\s+)?(high|medium|low\s+priority\s+)?/i, '').trim(),
          subject: subjects[0]?.name || 'General',
          priority: 'high',
          duration: 60,
          dueDate: new Date().toISOString().split('T')[0],
        },
      });
    }

    return res.status(200).json({
      success: true,
      response: `Hi ${name}! Based on your actual Progress Pal data, you have ${subjects.length} active subjects and ${pendingTasks.length} pending tasks. I recommend focusing on ${lowest?.name || 'your lowest progress subject'} today!`,
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const studentContextString = JSON.stringify({
      studentName: studentData?.profile?.name || 'Student',
      dailyGoalMinutes: studentData?.profile?.dailyGoalMinutes || 180,
      subjects: (studentData?.subjects || []).map((s: any) => ({
        name: s.name,
        progressPercent: s.totalTopics > 0 ? Math.round((s.completedTopics / s.totalTopics) * 100) : 0,
        hoursStudied: s.totalHoursStudied,
      })),
      pendingTasks: (studentData?.tasks || []).filter((t: any) => !t.completed).map((t: any) => ({
        title: t.title,
        subject: t.subjectName,
        priority: t.priority,
        dueDate: t.dueDate,
      })),
    });

    if (action === 'generate_plan') {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Student Data:\n${studentContextString}\n\nGenerate today's optimal study plan.`,
        config: {
          systemInstruction: 'You are Progress Pal AI. Return strict JSON study plan conforming to schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              dailyFocusSubject: { type: Type.STRING },
              totalEstimatedMinutes: { type: Type.INTEGER },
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
              aiTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['summary', 'dailyFocusSubject', 'totalEstimatedMinutes', 'items', 'aiTips'],
          },
        },
      });

      const parsed = JSON.parse(response.text?.trim() || '{}');
      return res.status(200).json({
        success: true,
        studyPlan: {
          id: `plan-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          generatedAt: new Date().toISOString(),
          ...parsed,
        },
      });
    }

    if (action === 'parse_task') {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Parse task from input: "${message}". Context: ${studentContextString}`,
        config: {
          systemInstruction: 'Extract task attributes into structured JSON.',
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
      return res.status(200).json({ success: true, parsedTask });
    }

    const historyContext = (req.body.history || [])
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
        systemInstruction: `You are a helpful, friendly, and natural AI study coach and assistant (like ChatGPT).
You talk in a normal, conversational, and direct way — never overly formal, robotic, or stiff.

Student's study context:
${studentContextString}

Guidelines:
- Talk like a supportive peer and smart tutor.
- Answer whatever the student asks directly and clearly.
- Avoid robotic corporate greetings or overly formal headers.
- When relevant, reference their actual subjects, pending tasks, or goals naturally.
- Use clean formatting (short paragraphs, bullet points, or code snippets when helpful).`,
      },
    });

    return res.status(200).json({ success: true, response: response.text });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'AI request failed' });
  }
}
