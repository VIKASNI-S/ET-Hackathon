import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { callLLM } from '../utils/hf';
import { buildHealthScorePrompt } from '../utils/prompts';

const QUIZ_QUESTIONS = {
  emergency_fund: {
    question: "How many months of expenses have you saved?",
    options: [
      { id: "opt1", text: "0 months", points: 0 },
      { id: "opt2", text: "1–2 months", points: 5 },
      { id: "opt3", text: "3–6 months", points: 15 },
      { id: "opt4", text: "6+ months", points: 20 },
    ],
    maxPoints: 20,
    title: "Emergency Fund"
  },
  insurance: {
    question: "Do you have health + term insurance?",
    options: [
      { id: "opt1", text: "None", points: 0 },
      { id: "opt2", text: "Only health", points: 8 },
      { id: "opt3", text: "Both", points: 15 },
    ],
    maxPoints: 15,
    title: "Insurance"
  },
  investments: {
    question: "Do you invest regularly?",
    options: [
      { id: "opt1", text: "Never", points: 0 },
      { id: "opt2", text: "Sometimes", points: 8 },
      { id: "opt3", text: "Every month", points: 20 },
    ],
    maxPoints: 20,
    title: "Investments"
  },
  debt: {
    question: "What is your current debt situation?",
    options: [
      { id: "opt1", text: "High debt", points: 0 },
      { id: "opt2", text: "Manageable", points: 8 },
      { id: "opt3", text: "Debt-free", points: 15 },
    ],
    maxPoints: 15,
    title: "Debt"
  },
  tax_efficiency: {
    question: "Do you actively save tax?",
    options: [
      { id: "opt1", text: "No", points: 0 },
      { id: "opt2", text: "Not sure", points: 5 },
      { id: "opt3", text: "Yes", points: 15 },
    ],
    maxPoints: 15,
    title: "Tax Efficiency"
  },
  retirement: {
    question: "Do you have a retirement goal?",
    options: [
      { id: "opt1", text: "No", points: 0 },
      { id: "opt2", text: "Thinking about it", points: 5 },
      { id: "opt3", text: "Yes, with a plan", points: 15 },
    ],
    maxPoints: 15,
    title: "Retirement Planning"
  }
};

const getScoreBand = (score) => {
  if (score <= 40) return { color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-500', label: '🔴 Red', message: 'Needs urgent attention' };
  if (score <= 70) return { color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-500', label: '🟡 Amber', message: 'On the right track' };
  return { color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-500', label: '🟢 Green', message: 'Financially healthy' };
};

export default function MoneyHealthScore() {
  const [answers, setAnswers] = useState({});
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSelectOption = (questionKey, option) => {
    setAnswers(prev => ({
      ...prev,
      [questionKey]: option
    }));
  };

  const calculateScore = async () => {
    // Check if all questions are answered
    if (Object.keys(answers).length < Object.keys(QUIZ_QUESTIONS).length) {
      setError("Please answer all questions before calculating your score.");
      return;
    }
    setError(null);
    setIsCalculating(true);

    try {
      let totalScore = 0;
      const formattedData = {};

      Object.entries(answers).forEach(([key, opt]) => {
        totalScore += opt.points;
        formattedData[key] = {
          answer: opt.text,
          points: opt.points
        };
      });

      formattedData.total_score = totalScore;
      
      const band = getScoreBand(totalScore);

      // Call AI
      const prompt = buildHealthScorePrompt(formattedData);
      
      let aiResponse = null;
      try {
        aiResponse = await callLLM(prompt);
      } catch (err) {
        console.error("Failed to generate AI response", err);
        aiResponse = {
           overall_rating: band.message,
           recommendations: {},
           top_priority: "Save more, spend less.",
           encouragement: "Start today. Every step counts."
        };
      }

      setResult({
        totalScore,
        band,
        aiResponse,
        formattedData
      });

    } catch (err) {
      setError(err.message || 'An error occurred during calculation.');
    } finally {
      setIsCalculating(false);
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-softgreen to-white pb-12">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/app" className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold hover:opacity-90 transition shadow-sm border border-transparent">
              F
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Money Health Score</h1>
              <p className="text-xs text-slate-500">Know where you stand</p>
            </div>
          </div>
          <nav className="items-center gap-6 text-sm font-medium text-slate-600 flex">
             <Link to="/app" className="hover:text-primary transition">Back to Dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        {!result ? (
          <div className="animate-fade-in-up">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold text-slate-800 mb-3">Check Your Financial Pulse</h2>
              <p className="text-slate-600 text-lg max-w-xl mx-auto">
                Answer 6 simple questions to get your personalized Money Health Score out of 100, powered by AI.
              </p>
            </div>

            <div className="space-y-6">
              {Object.entries(QUIZ_QUESTIONS).map(([key, q], index) => (
                <div key={key} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition">
                  <h3 className="text-sm font-bold text-primary uppercase tracking-wider mb-1">
                    0{index + 1}. {q.title}
                  </h3>
                  <p className="text-lg font-semibold text-slate-800 mb-5">{q.question}</p>
                  
                  <div className="grid gap-3 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const isSelected = answers[key]?.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleSelectOption(key, opt)}
                          className={`text-left px-4 py-3 rounded-xl border-2 transition-all duration-200 ${
                            isSelected 
                            ? 'border-primary bg-primary/5 text-primary font-semibold shadow-inner' 
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 text-center animate-pulse">
                {error}
              </div>
            )}

            <div className="mt-8 text-center sticky bottom-6 z-40">
              <button
                onClick={calculateScore}
                disabled={isCalculating}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-primary to-secondary text-white font-bold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-70 disabled:hover:translate-y-0 text-lg"
              >
                {isCalculating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                    </svg>
                    Analyzing your setup...
                  </span>
                ) : (
                  "Calculate My Score"
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in-up space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-extrabold text-slate-800">Your Results Are In</h2>
              <p className="text-slate-600 mt-2">Here is a detailed breakdown of your financial health.</p>
            </div>

            {/* Score Card */}
            <div className={`bg-white rounded-3xl p-8 shadow-soft border-t-8 ${result.band.border} text-center relative overflow-hidden`}>
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <span className="text-9xl">📈</span>
              </div>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Overall Score</p>
              <div className="flex items-end justify-center gap-2 mb-2">
                <span className={`text-7xl font-black ${result.band.color}`}>{result.totalScore}</span>
                <span className="text-2xl font-bold text-slate-400 mb-2">/ 100</span>
              </div>
              <span className={`inline-block px-4 py-1 rounded-full text-sm font-bold mt-2 ${result.band.bg} ${result.band.color}`}>
                {result.band.label} — {result.band.message}
              </span>
              <p className="mt-6 text-slate-700 text-lg font-medium">{result.aiResponse?.overall_rating || "Great job taking the first step towards financial awareness!"}</p>
            </div>

            {/* Top Priority */}
            {result.aiResponse?.top_priority && (
              <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-2xl p-6 border border-orange-100 shadow-sm flex items-start gap-4">
                <div className="p-3 bg-orange-100 rounded-full shrink-0">
                  <span className="text-xl">⚠️</span>
                </div>
                <div>
                  <h4 className="font-bold text-orange-800 text-lg">Top Priority</h4>
                  <p className="text-orange-900 mt-1">{result.aiResponse.top_priority}</p>
                </div>
              </div>
            )}

            {/* Detailed Recommendations */}
            <div className="bg-white rounded-2xl shadow-soft border border-slate-100 overflow-hidden">
               <div className="p-5 bg-slate-50 border-b border-slate-100">
                  <h3 className="font-bold text-lg text-slate-800">AI Personalized Action Plan</h3>
               </div>
               <div className="divide-y divide-slate-100">
                  {Object.entries(QUIZ_QUESTIONS).map(([key, q]) => {
                    const score = result.formattedData[key].points;
                    const max = q.maxPoints;
                    const percent = (score / max) * 100;
                    const aiRec = result.aiResponse?.recommendations?.[key];
                    
                    return (
                      <div key={key} className="p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                         <div className="sm:w-1/3 shrink-0">
                            <p className="font-semibold text-slate-800">{q.title}</p>
                            <div className="flex items-center gap-2 text-sm mt-1">
                               <span className={`font-bold ${percent < 70 ? 'text-orange-500' : 'text-green-500'}`}>{score} / {max} pts</span>
                            </div>
                         </div>
                         <div className="sm:w-2/3">
                            <p className="text-sm text-slate-500 mb-2">You answered: <span className="font-medium text-slate-700">{result.formattedData[key].answer}</span></p>
                            {percent < 70 && aiRec ? (
                               <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 text-sm text-blue-900 flex gap-2">
                                  <span>💡</span>
                                  <span>{aiRec}</span>
                               </div>
                            ) : (
                               <div className="text-sm text-green-700 flex gap-2 items-center opacity-80">
                                  <span>✅</span>
                                  <span>Looking solid! Keep up the good work.</span>
                               </div>
                            )}
                         </div>
                      </div>
                    )
                  })}
               </div>
            </div>

            {/* Encouragement */}
            {result.aiResponse?.encouragement && (
               <div className="text-center py-6 px-4">
                  <p className="text-xl font-medium text-slate-600 italic">"{result.aiResponse.encouragement}"</p>
               </div>
            )}

            {/* Actions */}
            <div className="flex justify-center mt-8 pb-8 flex-col sm:flex-row gap-4">
               <button onClick={resetQuiz} className="px-6 py-3 rounded-xl border-2 border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 hover:border-slate-300 transition">
                 Retake Assessment
               </button>
               <Link to="/app" className="px-6 py-3 rounded-xl bg-primary text-white font-semibold shadow-md hover:bg-primary/90 hover:shadow-lg transition flex items-center justify-center">
                 Return to Planner
               </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
