"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";

interface QuestionRow {
  question_id: number;
  question: string;
  answer: string | null;
  created_at: string;
  product: { product_id: number; product_name: string };
  user: { name: string };
}

export default function SellerQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const load = async () => {
    const res = await fetch("/api/seller/products", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setQuestions(d.questions || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitAnswer = async (id: number) => {
    const answer = (answers[id] || "").trim();
    if (!answer) return;
    const res = await fetch(`/api/seller/questions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });
    if (res.ok) {
      setAnswers((prev) => ({ ...prev, [id]: "" }));
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="inline-flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <MessageSquare className="h-5 w-5 text-[#F85606]" />
          Customer Q&A
        </h1>
        <p className="text-xs text-slate-500">
          Answer product questions from shoppers. Customers are notified automatically.
        </p>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No customer questions yet.
        </div>
      ) : (
        questions.map((q) => (
          <div key={q.question_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-bold text-slate-900">{q.product.product_name}</span>
              <span>Asked by {q.user.name}</span>
            </div>
            <p className="text-xs font-semibold text-slate-800">Q: {q.question}</p>
            {q.answer ? (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <strong>Your Answer:</strong> {q.answer}
              </p>
            ) : (
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={answers[q.question_id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.question_id]: e.target.value }))
                  }
                  placeholder="Write your answer..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  onClick={() => submitAnswer(q.question_id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                >
                  <Send className="h-3.5 w-3.5" />
                  Reply
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
