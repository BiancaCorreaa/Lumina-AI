import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, CheckCircle2, Sparkles, RotateCcw, Send, Star,
  Brain, Flame, Target, DollarSign, MessageSquare, Zap, Heart,
  Lightbulb, HelpCircle, TrendingUp, ArrowRight, Calendar,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Message, MessageAvatar, MessageContent, MessageGroup } from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  MessageScroller, MessageScrollerButton, MessageScrollerContent,
  MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "idle" | "category-select" | "ai-thinking" | "awaiting-choice" | "user-chose" | "decided";

type Category =
  | "productivity" | "finance" | "business" | "communication"
  | "human-behavior" | "discipline" | "relationship" | "philosophy"
  | "critical-thinking" | "self-help";

interface TradeOff { label: string; rating: "good" | "neutral" | "bad"; }
interface WhyReason { icon: string; text: string; }
interface LearningWeek { days: string; focus: string; activity: string; }

interface BookOption {
  id: string;
  title: string;
  author: string;
  pages: number;
  rating: number;
  cover: string;
  coverImg: string;
  summary: string;
  whyThis: WhyReason[];
  tradeoffs: TradeOff[];
  learningPlan: LearningWeek[];
  aiPick?: boolean;
}

type ChatItem =
  | { type: "marker"; id: string; text: string }
  | { type: "ai"; id: string; text: string }
  | { type: "typing"; id: string }
  | { type: "category-picker"; id: string }
  | { type: "user"; id: string; text: string }
  | { type: "book-card"; id: string; category: Category }
  | { type: "ai-confirm"; id: string; bookId: string; category: Category };

// ─── Categories ───────────────────────────────────────────────────────────────

const CATEGORIES: Record<Category, { label: string; icon: React.ReactNode; description: string; color: string }> = {
  productivity:         { label: "Productivity",      icon: <Zap className="size-4" />,           description: "Do more of what matters",  color: "text-amber-600 bg-amber-50 border-amber-200" },
  finance:              { label: "Personal Finance",  icon: <DollarSign className="size-4" />,    description: "Build wealth & freedom",   color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
  business:             { label: "Business",          icon: <TrendingUp className="size-4" />,    description: "Strategy & execution",     color: "text-blue-600 bg-blue-50 border-blue-200" },
  communication:        { label: "Communication",     icon: <MessageSquare className="size-4" />, description: "Speak & persuade better",  color: "text-violet-600 bg-violet-50 border-violet-200" },
  "human-behavior":     { label: "Human Behavior",    icon: <Brain className="size-4" />,         description: "Understand people",        color: "text-rose-600 bg-rose-50 border-rose-200" },
  discipline:           { label: "Discipline",        icon: <Flame className="size-4" />,         description: "Mental toughness",         color: "text-orange-600 bg-orange-50 border-orange-200" },
  relationship:         { label: "Relationships",     icon: <Heart className="size-4" />,         description: "Love & connection",        color: "text-pink-600 bg-pink-50 border-pink-200" },
  philosophy:           { label: "Philosophy",        icon: <Lightbulb className="size-4" />,     description: "How to live well",         color: "text-indigo-600 bg-indigo-50 border-indigo-200" },
  "critical-thinking":  { label: "Critical Thinking", icon: <Target className="size-4" />,        description: "Think without bias",       color: "text-teal-600 bg-teal-50 border-teal-200" },
  "self-help":          { label: "Self Help",         icon: <HelpCircle className="size-4" />,    description: "Mindset & inner growth",   color: "text-fuego-600 bg-fuego-50 border-fuego-200" },
};

// ─── Books ────────────────────────────────────────────────────────────────────

const OL = "https://covers.openlibrary.org/b/isbn/";

const BOOKS: Record<Category, BookOption[]> = {
  productivity: [
    { id: "atomic-habits", title: "Atomic Habits", author: "James Clear", pages: 320, rating: 4.9, cover: "⚛️", coverImg: `${OL}9780735211292-M.jpg`, aiPick: true,
      summary: "Tiny 1% improvements compounded over time produce remarkable results. The definitive system for building good habits and breaking bad ones.",
      whyThis: [{ icon: "✓", text: "Builds lasting productivity systems" }, { icon: "✓", text: "Teaches habit stacking and cue-reward loops" }, { icon: "✓", text: "Immediately applicable — start today" }],
      tradeoffs: [{ label: "Most actionable habit book written", rating: "good" }, { label: "Familiar if you've read habit books before", rating: "neutral" }, { label: "Every chapter has a usable framework", rating: "good" }, { label: "Light on deep psychology", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Fundamentals", activity: "Read chapters 1–5, map your current habit loops" }, { days: "Days 8–14", focus: "The 4 Laws", activity: "Apply one law per day to an existing habit" }, { days: "Days 15–21", focus: "Advanced Tactics", activity: "Design your environment for your target habit" }, { days: "Days 22–30", focus: "Embedding & Reflection", activity: "Track streak, journal one insight per chapter" }] },
    { id: "deep-work", title: "Deep Work", author: "Cal Newport", pages: 296, rating: 4.7, cover: "🧠", coverImg: `${OL}9781455586691-M.jpg`,
      summary: "The ability to focus without distraction is the superpower of the 21st century. Newport gives you rules and rituals to cultivate it.",
      whyThis: [{ icon: "✓", text: "Reclaims hours lost to shallow distractions" }, { icon: "✓", text: "Practical scheduling frameworks" }, { icon: "✓", text: "Life-changing for knowledge workers" }],
      tradeoffs: [{ label: "Immediately changes how you protect your time", rating: "good" }, { label: "Dense — rewards slow reading", rating: "neutral" }, { label: "Can feel prescriptive", rating: "neutral" }, { label: "Best for office/remote workers", rating: "good" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Hypothesis", activity: "Read Part 1, audit where your shallow work lives" }, { days: "Days 8–16", focus: "Rules for Deep Work", activity: "Implement one scheduling rule (e.g. time blocking)" }, { days: "Days 17–23", focus: "Rituals & Routines", activity: "Design your shutdown ritual and deep-work environment" }, { days: "Days 24–30", focus: "Full Integration", activity: "Run a 90-min deep session daily, track output quality" }] },
    { id: "finish-start", title: "Finish What You Start", author: "Peter Hollins", pages: 172, rating: 4.3, cover: "✅", coverImg: `${OL}9781721825509-M.jpg`,
      summary: "Why we quit and how to stop. Hollins tackles resistance, distraction, and mental blocks to help you follow through on everything.",
      whyThis: [{ icon: "✓", text: "Identifies your personal quitting triggers" }, { icon: "✓", text: "Teaches mental momentum building" }, { icon: "✓", text: "Short enough to finish — irony intended" }],
      tradeoffs: [{ label: "Readable in one sitting", rating: "good" }, { label: "Very direct with zero fluff", rating: "good" }, { label: "Less depth than longer books", rating: "neutral" }, { label: "Perfect if completion is your problem", rating: "good" }],
      learningPlan: [{ days: "Days 1–5", focus: "Diagnosis", activity: "Read the book, identify your top 2 quitting patterns" }, { days: "Days 6–12", focus: "Friction Removal", activity: "Remove one obstacle from your current project" }, { days: "Days 13–20", focus: "Momentum Tactics", activity: "Use the 2-minute start rule daily" }, { days: "Days 21–30", focus: "Finish Something", activity: "Complete one project you've been avoiding" }] },
    { id: "do-it-today", title: "Do It Today", author: "Darius Foroux", pages: 188, rating: 4.2, cover: "📅", coverImg: `${OL}9789083004846-M.jpg`,
      summary: "A practical guide to overcoming procrastination and getting things done — today, not someday. No fluff, pure action.",
      whyThis: [{ icon: "✓", text: "Breaks the procrastination cycle" }, { icon: "✓", text: "Simple daily action framework" }, { icon: "✓", text: "Short enough to read in one weekend" }],
      tradeoffs: [{ label: "Short and immediately actionable", rating: "good" }, { label: "Overlaps with other productivity books", rating: "neutral" }, { label: "Direct, no-nonsense writing style", rating: "good" }, { label: "Less depth than longer alternatives", rating: "bad" }],
      learningPlan: [{ days: "Days 1–5", focus: "Core Mindset", activity: "Read the book, pick your one daily priority system" }, { days: "Days 6–15", focus: "Daily Practice", activity: "Set one non-negotiable task each morning" }, { days: "Days 16–23", focus: "Review & Adjust", activity: "Weekly review — what did you avoid and why?" }, { days: "Days 24–30", focus: "Habit Lock-in", activity: "Automate your daily task list setup" }] },
    { id: "art-laziness", title: "The Art of Laziness", author: "Maxime Lagacé", pages: 128, rating: 4.1, cover: "😴", coverImg: `${OL}9781990000000-M.jpg`,
      summary: "Stop glorifying busyness. This short manifesto argues that rest, simplicity, and doing less is the path to your best work.",
      whyThis: [{ icon: "✓", text: "Challenges toxic hustle culture" }, { icon: "✓", text: "Reframes rest as strategic advantage" }, { icon: "✓", text: "Perfect counter-balance to grind mentality" }],
      tradeoffs: [{ label: "Very short — done in an hour", rating: "good" }, { label: "More philosophy than tactics", rating: "neutral" }, { label: "Challenges hustle culture directly", rating: "good" }, { label: "Light on structure", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–3", focus: "Read & Reflect", activity: "Read the full book, note every idea that challenges you" }, { days: "Days 4–10", focus: "Subtraction", activity: "Remove one low-value task from your week" }, { days: "Days 11–20", focus: "Strategic Rest", activity: "Schedule one real rest period per day — protect it" }, { days: "Days 21–30", focus: "Simplify", activity: "Audit your commitments, say no to one thing" }] },
  ],
  finance: [
    { id: "psychology-money", title: "The Psychology of Money", author: "Morgan Housel", pages: 256, rating: 4.9, cover: "🧾", coverImg: `${OL}9780857197689-M.jpg`, aiPick: true,
      summary: "19 short chapters on why people do weird things with money — and what to do instead. The best modern book on wealth mindset.",
      whyThis: [{ icon: "✓", text: "Rewires your relationship with money" }, { icon: "✓", text: "Explains why behavior beats knowledge in investing" }, { icon: "✓", text: "Every chapter is standalone — easy to absorb" }],
      tradeoffs: [{ label: "Best modern money mindset book", rating: "good" }, { label: "Light on specific investment tactics", rating: "neutral" }, { label: "Every chapter stands alone", rating: "good" }, { label: "Won't teach you to invest", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Core Concepts", activity: "Read 3 chapters/day, journal your current money beliefs" }, { days: "Days 8–15", focus: "Behavioral Audit", activity: "Review your last 30 days of spending against your values" }, { days: "Days 16–22", focus: "Apply Frameworks", activity: "Define your 'enough' number and long-term wealth goal" }, { days: "Days 23–30", focus: "Systems", activity: "Set up one automated savings or investment action" }] },
    { id: "millionaire-fastlane", title: "The Millionaire Fastlane", author: "MJ DeMarco", pages: 336, rating: 4.7, cover: "🚀", coverImg: `${OL}9780984358106-M.jpg`,
      summary: "Ditch the 40-year plan. DeMarco explains why the standard wealth script is broken — and how to build wealth fast through entrepreneurship.",
      whyThis: [{ icon: "✓", text: "Exposes the 'slowlane' wealth trap" }, { icon: "✓", text: "Framework for building scalable income" }, { icon: "✓", text: "Paradigm-shifting — you'll never think the same" }],
      tradeoffs: [{ label: "Paradigm-shifting and motivating", rating: "good" }, { label: "Aggressive tone not for everyone", rating: "neutral" }, { label: "Strong entrepreneurial wealth framework", rating: "good" }, { label: "Less applicable to traditional careers", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "The Roadmap", activity: "Read Parts 1–3, audit your current income model" }, { days: "Days 9–16", focus: "The Fastlane Formula", activity: "Identify one scalable income idea you could test" }, { days: "Days 17–24", focus: "Value Creation", activity: "Map out how you could create value for 1,000+ people" }, { days: "Days 25–30", focus: "First Step", activity: "Take one concrete action toward the idea" }] },
    { id: "simple-path-wealth", title: "The Simple Path to Wealth", author: "JL Collins", pages: 286, rating: 4.8, cover: "📈", coverImg: `${OL}9781533667922-M.jpg`,
      summary: "Index funds, low fees, and time. Collins makes investing simple — originally written as a letter to his daughter.",
      whyThis: [{ icon: "✓", text: "Clearest investing guide for beginners" }, { icon: "✓", text: "Removes all the noise from investing" }, { icon: "✓", text: "Evidence-backed, low-effort strategy" }],
      tradeoffs: [{ label: "Clearest investing book for beginners", rating: "good" }, { label: "US-centric advice", rating: "neutral" }, { label: "Cuts through all the noise", rating: "good" }, { label: "Won't satisfy advanced investors", rating: "bad" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Philosophy", activity: "Read Parts 1–2, understand why index funds win" }, { days: "Days 8–15", focus: "Your Numbers", activity: "Calculate your FI number and current savings rate" }, { days: "Days 16–23", focus: "Action Plan", activity: "Open or review your investment account setup" }, { days: "Days 24–30", focus: "Automate", activity: "Set up automatic monthly investment contribution" }] },
    { id: "richest-man-babylon", title: "The Richest Man in Babylon", author: "George S. Clason", pages: 144, rating: 4.6, cover: "🏛️", coverImg: `${OL}9780451205360-M.jpg`,
      summary: "Timeless money lessons told through parables set in ancient Babylon. Pay yourself first, live below your means — simple and memorable.",
      whyThis: [{ icon: "✓", text: "Core money principles that never expire" }, { icon: "✓", text: "Story format makes lessons stick" }, { icon: "✓", text: "Short enough to finish in one evening" }],
      tradeoffs: [{ label: "Timeless principles still work today", rating: "good" }, { label: "Archaic language takes getting used to", rating: "neutral" }, { label: "Short and memorable", rating: "good" }, { label: "Very basic — not for experienced investors", rating: "bad" }],
      learningPlan: [{ days: "Days 1–4", focus: "Read", activity: "Read the full book, note the 7 cures for a lean purse" }, { days: "Days 5–12", focus: "Apply Cure 1", activity: "Pay yourself first — set aside 10% of next income" }, { days: "Days 13–21", focus: "Apply Cures 2–5", activity: "Control expenses, invest wisely, protect from loss" }, { days: "Days 22–30", focus: "Embed", activity: "Write your own 'wealth rules' based on the parables" }] },
    { id: "how-get-rich", title: "How to Get Rich", author: "Felix Dennis", pages: 352, rating: 4.5, cover: "💷", coverImg: `${OL}9781591842453-M.jpg`,
      summary: "A brutally honest memoir from a self-made multimillionaire. No theory — raw experience, hard truths, and the real costs of wealth.",
      whyThis: [{ icon: "✓", text: "Honest about what wealth actually costs" }, { icon: "✓", text: "Gives the mindset of a real self-made millionaire" }, { icon: "✓", text: "Entertaining and impossible to put down" }],
      tradeoffs: [{ label: "Refreshingly honest about the sacrifices", rating: "good" }, { label: "More memoir than how-to manual", rating: "neutral" }, { label: "Entertaining and unputdownable", rating: "good" }, { label: "Some advice is extreme", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "Read & Absorb", activity: "Read Parts 1–3, note every counter-intuitive idea" }, { days: "Days 9–16", focus: "Mindset Audit", activity: "Identify your biggest mental block around wealth" }, { days: "Days 17–24", focus: "Ownership Thinking", activity: "Find one area where you can own more of your output" }, { days: "Days 25–30", focus: "Action", activity: "Define your version of 'enough' and your first move" }] },
  ],
  business: [
    { id: "next-five-moves", title: "Your Next Five Moves", author: "Patrick Bet-David", pages: 320, rating: 4.6, cover: "♟️", coverImg: `${OL}9781982154813-M.jpg`, aiPick: true,
      summary: "Think like a chess grandmaster in business. Bet-David teaches you to strategize five moves ahead in entrepreneurship and leadership.",
      whyThis: [{ icon: "✓", text: "Strategic thinking framework you can apply immediately" }, { icon: "✓", text: "Covers self-mastery, team, and competition" }, { icon: "✓", text: "Written by a practicing entrepreneur, not a professor" }],
      tradeoffs: [{ label: "Practical strategic framework", rating: "good" }, { label: "Best for entrepreneurs and founders", rating: "good" }, { label: "Less useful for corporate employees", rating: "neutral" }, { label: "Engaging storytelling", rating: "good" }],
      learningPlan: [{ days: "Days 1–7", focus: "Know Yourself", activity: "Read Part 1, write your personal mission and 5-year vision" }, { days: "Days 8–15", focus: "Think Ahead", activity: "Map your next 5 moves for a current business challenge" }, { days: "Days 16–23", focus: "Build Your Team", activity: "Identify one gap in your team or skills" }, { days: "Days 24–30", focus: "Competition", activity: "Analyze your top competitor using the book's framework" }] },
    { id: "diary-ceo", title: "The Diary of a CEO", author: "Steven Bartlett", pages: 384, rating: 4.7, cover: "📓", coverImg: `${OL}9780593539521-M.jpg`,
      summary: "33 laws of business and life from the Dragons' Den star. Raw, personal, and packed with hard-won insight from building a company from scratch.",
      whyThis: [{ icon: "✓", text: "Real founder lessons, not textbook theory" }, { icon: "✓", text: "Covers mindset, marketing, and leadership" }, { icon: "✓", text: "Honest about failure — makes it credible" }],
      tradeoffs: [{ label: "Honest and deeply personal", rating: "good" }, { label: "Some laws stronger than others", rating: "neutral" }, { label: "Great for aspiring entrepreneurs", rating: "good" }, { label: "Broad — not deep on any one topic", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "Foundation Laws", activity: "Read Laws 1–11, pick one to implement this week" }, { days: "Days 9–16", focus: "Story Laws", activity: "Read Laws 12–22, apply one storytelling principle" }, { days: "Days 17–24", focus: "Philosophy Laws", activity: "Read Laws 23–33, write your own leadership philosophy" }, { days: "Days 25–30", focus: "Your Laws", activity: "Write your own 5 laws based on your experience so far" }] },
    { id: "good-to-great", title: "Good to Great", author: "Jim Collins", pages: 320, rating: 4.6, cover: "🏆", coverImg: `${OL}9780066620992-M.jpg`,
      summary: "Why some companies make the leap to greatness while others don't — drawn from 5 years of research on 1,435 Fortune 500 companies.",
      whyThis: [{ icon: "✓", text: "Teaches the Hedgehog Concept for focus" }, { icon: "✓", text: "Evidence-based — not opinion or anecdote" }, { icon: "✓", text: "Applicable to teams, companies, and careers" }],
      tradeoffs: [{ label: "Rigorous research-backed framework", rating: "good" }, { label: "Some featured companies have since declined", rating: "bad" }, { label: "The Hedgehog Concept alone is worth it", rating: "good" }, { label: "Slow start but pays off", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Level 5 Leadership", activity: "Read chapters 1–3, assess your own leadership level" }, { days: "Days 8–15", focus: "The Hedgehog", activity: "Define your intersection of passion, skill, and value" }, { days: "Days 16–23", focus: "Culture of Discipline", activity: "Identify one area where you need more disciplined action" }, { days: "Days 24–30", focus: "Flywheel", activity: "Map the compounding momentum loop in your work" }] },
    { id: "personal-mba", title: "The Personal MBA", author: "Josh Kaufman", pages: 464, rating: 4.5, cover: "🎓", coverImg: `${OL}9781591845799-M.jpg`,
      summary: "Everything an MBA teaches you in one book — for a fraction of the cost and time. A complete self-directed business education.",
      whyThis: [{ icon: "✓", text: "Covers all core business disciplines in one place" }, { icon: "✓", text: "Designed for self-directed learners" }, { icon: "✓", text: "Saves $100k in tuition" }],
      tradeoffs: [{ label: "Encyclopedic business reference", rating: "good" }, { label: "Very long — best used as a reference", rating: "neutral" }, { label: "Saves enormous time and money", rating: "good" }, { label: "Lacks depth on any single topic", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Value Creation", activity: "Read Part 1, define the value you create for others" }, { days: "Days 8–15", focus: "Marketing & Sales", activity: "Read Parts 2–3, map your current customer journey" }, { days: "Days 16–23", focus: "Delivery & Finance", activity: "Read Parts 4–5, identify your biggest operational gap" }, { days: "Days 24–30", focus: "The Human Mind", activity: "Read Part 6, apply one mental model to a current problem" }] },
    { id: "harvard-business", title: "HBR's 10 Must Reads", author: "Harvard Business Review", pages: 352, rating: 4.4, cover: "📚", coverImg: `${OL}9781422133446-M.jpg`,
      summary: "The best Harvard Business Review articles on leadership, strategy, and management — curated into one essential reference volume.",
      whyThis: [{ icon: "✓", text: "World-class thinking from top business schools" }, { icon: "✓", text: "Covers leadership, strategy, and management" }, { icon: "✓", text: "Each article is self-contained — flexible reading" }],
      tradeoffs: [{ label: "World-class thinking", rating: "good" }, { label: "Academic tone", rating: "neutral" }, { label: "Covers many topics in one place", rating: "good" }, { label: "Best for managers and leaders", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Leadership", activity: "Read first 3 articles, note which leadership style you use" }, { days: "Days 8–15", focus: "Strategy", activity: "Read next 3 articles, apply one framework to your work" }, { days: "Days 16–23", focus: "Management", activity: "Read next 2 articles, identify one management habit to change" }, { days: "Days 24–30", focus: "Integration", activity: "Write a 1-page strategy memo using what you've learned" }] },
  ],
  communication: [
    { id: "never-split-diff", title: "Never Split the Difference", author: "Chris Voss", pages: 288, rating: 4.8, cover: "🔍", coverImg: `${OL}9780062407801-M.jpg`, aiPick: true,
      summary: "FBI hostage negotiator teaches you negotiation. Tactical empathy, mirroring, and the 'no' technique work in every conversation.",
      whyThis: [{ icon: "✓", text: "Teaches tactical empathy — the highest communication skill" }, { icon: "✓", text: "Works in salary, sales, and personal negotiations" }, { icon: "✓", text: "Practical techniques you can use tomorrow" }],
      tradeoffs: [{ label: "Most practical negotiation book available", rating: "good" }, { label: "Engaging thriller-like writing", rating: "good" }, { label: "FBI examples don't always translate", rating: "neutral" }, { label: "Tactics need practice to feel natural", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Tactical Empathy", activity: "Read chapters 1–4, practice mirroring in 3 real conversations" }, { days: "Days 8–15", focus: "The Accusation Audit", activity: "Use labeling in one difficult conversation this week" }, { days: "Days 16–22", focus: "The 'No' Technique", activity: "Restructure one request to invite a 'no' first" }, { days: "Days 23–30", focus: "Full Toolkit", activity: "Negotiate something — a bill, deadline, or request" }] },
    { id: "win-friends", title: "How to Win Friends and Influence People", author: "Dale Carnegie", pages: 291, rating: 4.7, cover: "🤝", coverImg: `${OL}9780671027032-M.jpg`,
      summary: "The original people skills book. Carnegie's principles for making friends, handling disagreements, and leading people remain unmatched after 80 years.",
      whyThis: [{ icon: "✓", text: "Foundational — still the best people-skills book" }, { icon: "✓", text: "Every principle is actionable from day one" }, { icon: "✓", text: "Teaches genuine interest in others as a superpower" }],
      tradeoffs: [{ label: "Foundational and timeless", rating: "good" }, { label: "Language and examples feel dated", rating: "neutral" }, { label: "Every principle is actionable", rating: "good" }, { label: "Some feel it teaches manipulation", rating: "bad" }],
      learningPlan: [{ days: "Days 1–7", focus: "Handling People", activity: "Read Part 1, apply one principle per day" }, { days: "Days 8–15", focus: "Making Friends", activity: "Read Part 2, use someone's name 3x per conversation" }, { days: "Days 16–22", focus: "Win People Over", activity: "Read Part 3, let others talk 70% of the time" }, { days: "Days 23–30", focus: "Leadership", activity: "Read Part 4, give genuine praise daily — track reactions" }] },
    { id: "talk-like-ted", title: "Talk Like TED", author: "Carmine Gallo", pages: 272, rating: 4.5, cover: "🎤", coverImg: `${OL}9781250061539-M.jpg`,
      summary: "The 9 public-speaking secrets of the world's top minds, drawn from 500 TED Talks. Transform how you present ideas.",
      whyThis: [{ icon: "✓", text: "Specific techniques from the best speakers alive" }, { icon: "✓", text: "Makes presentations memorable and compelling" }, { icon: "✓", text: "Works for any audience size" }],
      tradeoffs: [{ label: "Practical and immediately applicable", rating: "good" }, { label: "Best for presenters and speakers", rating: "good" }, { label: "Some examples feel repetitive", rating: "neutral" }, { label: "Less useful for written communication", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Emotional", activity: "Read secrets 1–3, find your 'holy smokes' moment" }, { days: "Days 8–15", focus: "The Novel", activity: "Read secrets 4–6, add one unexpected element to a talk" }, { days: "Days 16–22", focus: "The Memorable", activity: "Read secrets 7–9, create one vivid demo or story" }, { days: "Days 23–30", focus: "Deliver", activity: "Give one presentation using all 9 secrets — record yourself" }] },
    { id: "crucial-conversations", title: "Crucial Conversations", author: "Kerry Patterson", pages: 272, rating: 4.6, cover: "🗣️", coverImg: `${OL}9780071771320-M.jpg`,
      summary: "How to handle high-stakes conversations when emotions run high and opinions differ. The go-to book for managers and leaders.",
      whyThis: [{ icon: "✓", text: "Essential for anyone who leads people" }, { icon: "✓", text: "Turns confrontation into collaboration" }, { icon: "✓", text: "Teaches the STATE method for difficult dialogue" }],
      tradeoffs: [{ label: "Essential for managers and leaders", rating: "good" }, { label: "Dense with frameworks", rating: "neutral" }, { label: "Changes how you handle conflict", rating: "good" }, { label: "Takes practice to apply", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Start with Heart", activity: "Read chapters 1–4, identify your most crucial pending conversation" }, { days: "Days 8–15", focus: "Create Safety", activity: "Read chapters 5–7, have one conversation you've been avoiding" }, { days: "Days 16–22", focus: "STATE Your Path", activity: "Read chapters 8–10, use the STATE method once" }, { days: "Days 23–30", focus: "Move to Action", activity: "Apply the full framework to a real team situation" }] },
    { id: "communication-book", title: "The Communication Book", author: "Mikael Krogerus", pages: 192, rating: 4.3, cover: "💬", coverImg: `${OL}9780393652413-M.jpg`,
      summary: "44 communication models in one slim, visual volume — from Socrates to modern psychology. Fast, practical, and surprisingly deep.",
      whyThis: [{ icon: "✓", text: "44 models — one per page, instantly scannable" }, { icon: "✓", text: "Covers listening, presenting, convincing, and leading" }, { icon: "✓", text: "Great reference to return to again and again" }],
      tradeoffs: [{ label: "Fast to read — one model per page", rating: "good" }, { label: "Broad but not deep on any one model", rating: "neutral" }, { label: "Great ongoing reference", rating: "good" }, { label: "Better as a supplement", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–5", focus: "Read Through", activity: "Read all 44 models, mark the 5 most relevant to you" }, { days: "Days 6–14", focus: "Apply Model 1", activity: "Pick your top model and use it daily for a week" }, { days: "Days 15–22", focus: "Apply Model 2", activity: "Layer in your second model in real conversations" }, { days: "Days 23–30", focus: "Build a Library", activity: "Write your own communication cheat-sheet from the book" }] },
  ],
  "human-behavior": [
    { id: "laws-human-nature", title: "The Laws of Human Nature", author: "Robert Greene", pages: 624, rating: 4.7, cover: "🔮", coverImg: `${OL}9780525428145-M.jpg`, aiPick: true,
      summary: "18 laws explaining why people behave as they do — and how to use that knowledge wisely. Greene's most comprehensive and humane work.",
      whyThis: [{ icon: "✓", text: "Deepest book ever written on human psychology" }, { icon: "✓", text: "Teaches you to read people with precision" }, { icon: "✓", text: "Each law has a historical master as a guide" }],
      tradeoffs: [{ label: "Deepest book on human psychology", rating: "good" }, { label: "Extremely long — a serious commitment", rating: "bad" }, { label: "Changes how you read people", rating: "good" }, { label: "Dense with historical examples", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Laws 1–5", activity: "Read and journal: where do you see each law in your life?" }, { days: "Days 8–15", focus: "Laws 6–10", activity: "Identify one person in your life for each law" }, { days: "Days 16–22", focus: "Laws 11–15", activity: "Apply one law consciously in a real situation" }, { days: "Days 23–30", focus: "Laws 16–18", activity: "Write your own field guide to reading the people you know" }] },
    { id: "influence", title: "Influence", author: "Robert Cialdini", pages: 336, rating: 4.7, cover: "🧲", coverImg: `${OL}9780061241895-M.jpg`,
      summary: "The 7 principles of persuasion — reciprocity, commitment, social proof, authority, liking, scarcity, and unity. The bible of influence.",
      whyThis: [{ icon: "✓", text: "Most cited book in marketing, sales, and negotiation" }, { icon: "✓", text: "Research-backed with real psychological experiments" }, { icon: "✓", text: "Teaches you to spot and use influence ethically" }],
      tradeoffs: [{ label: "Most cited persuasion book ever", rating: "good" }, { label: "Research-backed with real experiments", rating: "good" }, { label: "Some examples feel dated", rating: "neutral" }, { label: "Can feel manipulative if misused", rating: "bad" }],
      learningPlan: [{ days: "Days 1–7", focus: "Reciprocity & Commitment", activity: "Read chapters 1–3, spot these triggers in ads and conversations" }, { days: "Days 8–15", focus: "Social Proof & Authority", activity: "Read chapters 4–5, audit how you use authority in your work" }, { days: "Days 16–22", focus: "Liking & Scarcity", activity: "Read chapters 6–7, find one ethical application for each" }, { days: "Days 23–30", focus: "Unity", activity: "Read chapter 8, design one communication using all 7 principles" }] },
    { id: "48-laws-power", title: "The 48 Laws of Power", author: "Robert Greene", pages: 452, rating: 4.6, cover: "👑", coverImg: `${OL}9780140280197-M.jpg`,
      summary: "A ruthless study of power drawn from 3,000 years of history. Whether you follow these laws or defend against them, you need to know them.",
      whyThis: [{ icon: "✓", text: "Unmatched depth on power dynamics and politics" }, { icon: "✓", text: "Every law illustrated with a historical story" }, { icon: "✓", text: "Equally useful for offense and defense" }],
      tradeoffs: [{ label: "Unmatched depth on power dynamics", rating: "good" }, { label: "Amoral — can be used for good or ill", rating: "neutral" }, { label: "Every law has a rich historical example", rating: "good" }, { label: "Very long — best read slowly", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "Laws 1–12", activity: "Read each law, identify where you've seen it in real life" }, { days: "Days 9–16", focus: "Laws 13–24", activity: "Note which laws are being used against you right now" }, { days: "Days 17–23", focus: "Laws 25–36", activity: "Choose 3 laws to defend against in your current environment" }, { days: "Days 24–30", focus: "Laws 37–48", activity: "Write your personal power principles based on the book" }] },
    { id: "art-thinking-clearly", title: "The Art of Thinking Clearly", author: "Rolf Dobelli", pages: 384, rating: 4.4, cover: "🔭", coverImg: `${OL}9780062219695-M.jpg`,
      summary: "99 cognitive biases explained simply. A catalogue of the ways your brain tricks you — and how to think around each one.",
      whyThis: [{ icon: "✓", text: "One bias per chapter — instantly actionable" }, { icon: "✓", text: "Teaches you to spot errors in your own thinking" }, { icon: "✓", text: "Makes you a sharper decision-maker immediately" }],
      tradeoffs: [{ label: "One bias per chapter — easy to dip in", rating: "good" }, { label: "Broad but shallow on each bias", rating: "neutral" }, { label: "Immediately improves your thinking", rating: "good" }, { label: "No overarching framework", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "First 33 Biases", activity: "Read 5 biases/day, note one you committed this week" }, { days: "Days 8–15", focus: "Next 33 Biases", activity: "Keep a 'bias journal' — spot them in news and conversations" }, { days: "Days 16–22", focus: "Final 33 Biases", activity: "Share 3 biases with a friend — teaching = learning" }, { days: "Days 23–30", focus: "Build a Checklist", activity: "Create a personal decision checklist using your top 10 biases" }] },
    { id: "surrounded-idiots", title: "Surrounded by Idiots", author: "Thomas Erikson", pages: 304, rating: 4.3, cover: "🎭", coverImg: `${OL}9781250179463-M.jpg`,
      summary: "The four personality types and how to communicate with each. Learn why other people aren't idiots — just wired differently.",
      whyThis: [{ icon: "✓", text: "Explains most workplace and relationship frustrations" }, { icon: "✓", text: "Teaches you to adapt your communication style" }, { icon: "✓", text: "Fun, easy read with immediate practical value" }],
      tradeoffs: [{ label: "Practical and immediately applicable", rating: "good" }, { label: "DISC model is simplified", rating: "bad" }, { label: "Fun and easy to read", rating: "good" }, { label: "Helps explain frustrating colleagues", rating: "good" }],
      learningPlan: [{ days: "Days 1–6", focus: "The Four Types", activity: "Read Part 1, identify your own primary type" }, { days: "Days 7–14", focus: "Identify Others", activity: "Map 5 people in your life to their types" }, { days: "Days 15–22", focus: "Adapt Your Style", activity: "Have one conversation per day adapted to the other person's type" }, { days: "Days 23–30", focus: "Team Dynamics", activity: "Use the model to improve one recurring team friction point" }] },
  ],
  discipline: [
    { id: "cant-hurt-me", title: "Can't Hurt Me", author: "David Goggins", pages: 364, rating: 4.9, cover: "🔥", coverImg: `${OL}9781544512273-M.jpg`, aiPick: true,
      summary: "From abused kid to Navy SEAL to world-record ultra-athlete. The most brutally honest and intense motivational story ever written.",
      whyThis: [{ icon: "✓", text: "Teaches the 40% Rule — you have more left than you think" }, { icon: "✓", text: "Shows what real mental callusing looks like" }, { icon: "✓", text: "Will permanently raise your standards for yourself" }],
      tradeoffs: [{ label: "Will light a fire under you", rating: "good" }, { label: "Graphic and confrontational", rating: "neutral" }, { label: "The 40% Rule alone is worth the read", rating: "good" }, { label: "Extreme path — hard to directly apply", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Accountability Mirror", activity: "Read chapters 1–4, do Goggins' accountability mirror exercise" }, { days: "Days 8–15", focus: "The Cookie Jar", activity: "Read chapters 5–7, build your own cookie jar of past wins" }, { days: "Days 16–22", focus: "Taking Souls", activity: "Read chapters 8–10, find one area where you can outwork everyone" }, { days: "Days 23–30", focus: "The 40% Rule", activity: "Do something every day that takes you to 40% — then keep going" }] },
    { id: "discipline-freedom", title: "Discipline Equals Freedom", author: "Jocko Willink", pages: 240, rating: 4.7, cover: "⚔️", coverImg: `${OL}9781250156945-M.jpg`,
      summary: "Navy SEAL commander on discipline, ownership, and mental toughness. Short, punchy, and relentless. Wake up earlier. Do more.",
      whyThis: [{ icon: "✓", text: "No fluff — every page demands action" }, { icon: "✓", text: "Teaches extreme ownership of your results" }, { icon: "✓", text: "Gets you out of bed earlier — guaranteed" }],
      tradeoffs: [{ label: "No fluff — every page is actionable", rating: "good" }, { label: "Militant tone not for everyone", rating: "neutral" }, { label: "Gets you out of bed earlier", rating: "good" }, { label: "Repetitive theme throughout", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–5", focus: "Philosophy", activity: "Read Part 1, set your new wake-up time 30 min earlier" }, { days: "Days 6–14", focus: "Daily Habits", activity: "Implement the morning routine from the book" }, { days: "Days 15–22", focus: "Ownership", activity: "Identify one area of your life where you're making excuses" }, { days: "Days 23–30", focus: "Compound", activity: "Stack discipline — add one more hard thing per day" }] },
    { id: "make-your-bed", title: "Make Your Bed", author: "Admiral William McRaven", pages: 144, rating: 4.6, cover: "🛏️", coverImg: `${OL}9781455570249-M.jpg`,
      summary: "10 life lessons from Navy SEAL training. Start with making your bed — small wins build the momentum for big ones.",
      whyThis: [{ icon: "✓", text: "Small wins create compounding momentum" }, { icon: "✓", text: "Teaches resilience through adversity" }, { icon: "✓", text: "Short enough to read and act on today" }],
      tradeoffs: [{ label: "Short — done in one sitting", rating: "good" }, { label: "Simple lessons with big impact", rating: "good" }, { label: "Military framing may not resonate with all", rating: "neutral" }, { label: "Very short on depth", rating: "bad" }],
      learningPlan: [{ days: "Days 1–3", focus: "Read", activity: "Read the full book, write down your 10 personal lessons" }, { days: "Days 4–10", focus: "Lessons 1–3", activity: "Make your bed daily, find the sugar cookie in your life" }, { days: "Days 11–20", focus: "Lessons 4–7", activity: "Do one thing every day that scares you a little" }, { days: "Days 21–30", focus: "Lessons 8–10", activity: "Find your version of hope when you're neck-deep in difficulty" }] },
    { id: "living-with-seal", title: "Living with a SEAL", author: "Jesse Itzler", pages: 256, rating: 4.5, cover: "💪", coverImg: `${OL}9781455534623-M.jpg`,
      summary: "A billionaire hires David Goggins to live in his home for a month and train him. Hilarious, inspiring, and eye-opening about comfort zones.",
      whyThis: [{ icon: "✓", text: "Shows what leaving your comfort zone really looks like" }, { icon: "✓", text: "Funny and fast — easy to read" }, { icon: "✓", text: "Proves ordinary people can do extraordinary things" }],
      tradeoffs: [{ label: "Hilarious and motivating simultaneously", rating: "good" }, { label: "More memoir than self-help manual", rating: "neutral" }, { label: "Fast and fun to read", rating: "good" }, { label: "Light on transferable frameworks", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–6", focus: "Read", activity: "Read the book, note every time comfort stopped you this week" }, { days: "Days 7–14", focus: "Physical Challenge", activity: "Add one daily physical challenge inspired by the book" }, { days: "Days 15–22", focus: "Mental Edge", activity: "Do one thing per day you don't feel like doing" }, { days: "Days 23–30", focus: "Your Month", activity: "Design your own 30-day challenge modeled on Jesse's experience" }] },
    { id: "power-discipline", title: "The Power of Discipline", author: "Daniel Walter", pages: 196, rating: 4.4, cover: "🎯", coverImg: `${OL}9781647800772-M.jpg`,
      summary: "How to use self-control and mental toughness to achieve your goals. A practical framework for building iron discipline from scratch.",
      whyThis: [{ icon: "✓", text: "Practical framework — not just motivation" }, { icon: "✓", text: "Covers the science of willpower and self-control" }, { icon: "✓", text: "Good starting point if Goggins feels too extreme" }],
      tradeoffs: [{ label: "Practical and well-structured", rating: "good" }, { label: "Covers similar ground to other discipline books", rating: "neutral" }, { label: "Good entry point for the topic", rating: "good" }, { label: "Less compelling than Goggins or Jocko", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–6", focus: "Core Concepts", activity: "Read Part 1, assess your current self-discipline score" }, { days: "Days 7–14", focus: "Daily Rituals", activity: "Design a morning ritual using the book's framework" }, { days: "Days 15–22", focus: "Willpower Science", activity: "Apply the ego depletion strategy to your hardest habit" }, { days: "Days 23–30", focus: "Systems", activity: "Replace one motivation-dependent habit with a system" }] },
  ],
  relationship: [
    { id: "how-not-die-alone", title: "How to Not Die Alone", author: "Logan Ury", pages: 320, rating: 4.5, cover: "💙", coverImg: `${OL}9781982120146-M.jpg`, aiPick: true,
      summary: "A behavioral scientist exposes the three bad dating tendencies and gives a science-backed guide to finding lasting love.",
      whyThis: [{ icon: "✓", text: "Research-backed — not just dating advice" }, { icon: "✓", text: "Identifies the specific patterns that keep people single" }, { icon: "✓", text: "Practical exercises, not vague wisdom" }],
      tradeoffs: [{ label: "Research-backed and refreshingly honest", rating: "good" }, { label: "Best for singles actively dating", rating: "neutral" }, { label: "Practical exercises you can use immediately", rating: "good" }, { label: "Less useful if already in a relationship", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Your Tendencies", activity: "Read Part 1, identify which of the 3 types you are" }, { days: "Days 8–15", focus: "Your Attachment Style", activity: "Read Part 2, map how your attachment affects your dating" }, { days: "Days 16–22", focus: "Choosing Better", activity: "Read Part 3, define your relationship non-negotiables" }, { days: "Days 23–30", focus: "Take Action", activity: "Apply one specific tactic from the book this week" }] },
    { id: "closer-to-love", title: "Closer to Love", author: "Vex King", pages: 256, rating: 4.6, cover: "❤️", coverImg: `${OL}9781529000993-M.jpg`,
      summary: "How to attract the relationships you want by becoming who you need to be. Self-love as the foundation of all great relationships.",
      whyThis: [{ icon: "✓", text: "Teaches self-love as the root of healthy relationships" }, { icon: "✓", text: "Beautiful writing that makes ideas stick" }, { icon: "✓", text: "Applicable to all relationships, not just romantic ones" }],
      tradeoffs: [{ label: "Warm, accessible, and encouraging", rating: "good" }, { label: "More spiritual than scientific", rating: "neutral" }, { label: "Beautiful writing style", rating: "good" }, { label: "Light on practical steps", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Self-Love Foundation", activity: "Read Part 1, write 3 things you genuinely love about yourself" }, { days: "Days 8–15", focus: "Boundaries", activity: "Read Part 2, identify one boundary you need to set" }, { days: "Days 16–22", focus: "Attract Better", activity: "Read Part 3, list qualities you want to embody first" }, { days: "Days 23–30", focus: "Practice", activity: "Do one act of self-love daily and track how it changes your energy" }] },
    { id: "how-adult", title: "How to Adult in Relationships", author: "David Richo", pages: 240, rating: 4.4, cover: "💛", coverImg: `${OL}9781590304570-M.jpg`,
      summary: "The five A's — attention, acceptance, appreciation, affection, allowing — and how to give and receive them in truly adult relationships.",
      whyThis: [{ icon: "✓", text: "Teaches the 5 A's framework for healthy bonds" }, { icon: "✓", text: "Emotionally intelligent and psychologically grounded" }, { icon: "✓", text: "Changes how you show up for others" }],
      tradeoffs: [{ label: "Thoughtful and emotionally intelligent", rating: "good" }, { label: "Dense psychological language", rating: "neutral" }, { label: "Changes how you show up in relationships", rating: "good" }, { label: "Better for reflection than quick tips", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "The 5 A's", activity: "Read chapters 1–4, score yourself on each A" }, { days: "Days 8–15", focus: "Giving", activity: "Practice one A per day — starting with attention" }, { days: "Days 16–22", focus: "Receiving", activity: "Notice when you block one of the 5 A's from others" }, { days: "Days 23–30", focus: "Integration", activity: "Choose your relationship intention for the next 90 days" }] },
    { id: "men-mars", title: "Men Are from Mars, Women Are from Venus", author: "John Gray", pages: 336, rating: 4.3, cover: "🪐", coverImg: `${OL}9780060574215-M.jpg`,
      summary: "The classic on how men and women communicate differently. Understanding this transforms partnerships — still widely read for a reason.",
      whyThis: [{ icon: "✓", text: "Explains most communication breakdowns in relationships" }, { icon: "✓", text: "Widely read — great for shared understanding with a partner" }, { icon: "✓", text: "Practical language for difficult conversations" }],
      tradeoffs: [{ label: "Explains many relationship frustrations", rating: "good" }, { label: "Binary gender framing feels dated", rating: "bad" }, { label: "Widely read — great for shared reference", rating: "good" }, { label: "Oversimplifies complex dynamics", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Different Worlds", activity: "Read Part 1, identify one current misunderstanding this explains" }, { days: "Days 8–15", focus: "Communication", activity: "Read Part 2, try one new communication approach this week" }, { days: "Days 16–22", focus: "Emotional Needs", activity: "Read Part 3, share one insight with your partner" }, { days: "Days 23–30", focus: "Practice", activity: "Use the 'cave and wave' framework in one real situation" }] },
    { id: "how-be-single", title: "How to Be Single and Happy", author: "Jennifer Taitz", pages: 288, rating: 4.3, cover: "🌸", coverImg: `${OL}9780143130864-M.jpg`,
      summary: "DBT-based strategies for living a full, meaningful life without waiting for a partner to make you complete. Evidence-based and compassionate.",
      whyThis: [{ icon: "✓", text: "Evidence-based — rooted in dialectical behavior therapy" }, { icon: "✓", text: "Empowering regardless of relationship status" }, { icon: "✓", text: "Teaches you to enjoy your own company fully" }],
      tradeoffs: [{ label: "Evidence-based and compassionate", rating: "good" }, { label: "Therapeutic tone — not everyone's style", rating: "neutral" }, { label: "Empowering regardless of relationship status", rating: "good" }, { label: "Some exercises feel clinical", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Mindfulness", activity: "Read Part 1, try the mindfulness exercises" }, { days: "Days 8–15", focus: "Values", activity: "Read Part 2, define what a full life looks like for you" }, { days: "Days 16–22", focus: "Behavior", activity: "Read Part 3, do one thing you've been putting off" }, { days: "Days 23–30", focus: "Thrive", activity: "Design your ideal week — assuming you're living it solo" }] },
  ],
  philosophy: [
    { id: "meditations", title: "Meditations", author: "Marcus Aurelius", pages: 256, rating: 4.8, cover: "🏛️", coverImg: `${OL}9780812968255-M.jpg`, aiPick: true,
      summary: "Private notes of a Roman emperor on Stoic philosophy. The most practical philosophy book ever written — still perfect after 2,000 years.",
      whyThis: [{ icon: "✓", text: "Stoic framework for handling any adversity" }, { icon: "✓", text: "Short entries — ideal for daily reading" }, { icon: "✓", text: "The most battle-tested philosophy in history" }],
      tradeoffs: [{ label: "Timeless wisdom — open to any page", rating: "good" }, { label: "Short entries ideal for daily reading", rating: "good" }, { label: "Translation quality varies", rating: "neutral" }, { label: "No narrative arc", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Books 1–4", activity: "Read one entry per day, journal what it means for your life" }, { days: "Days 8–15", focus: "Books 5–8", activity: "Apply one Stoic principle to a current difficulty" }, { days: "Days 16–22", focus: "Books 9–12", activity: "Practice negative visualization for something you fear losing" }, { days: "Days 23–30", focus: "Daily Practice", activity: "Start each morning with one passage — make it a permanent habit" }] },
    { id: "mans-search-meaning", title: "Man's Search for Meaning", author: "Viktor Frankl", pages: 165, rating: 4.9, cover: "🕯️", coverImg: `${OL}9780807014271-M.jpg`,
      summary: "Holocaust survivor Frankl explains how finding meaning — even in suffering — is the key to human resilience and purpose.",
      whyThis: [{ icon: "✓", text: "The most powerful argument for purpose ever written" }, { icon: "✓", text: "Changes how you relate to suffering and difficulty" }, { icon: "✓", text: "Short but permanently life-changing" }],
      tradeoffs: [{ label: "One of the most important books ever written", rating: "good" }, { label: "Deeply moving — emotionally demanding", rating: "neutral" }, { label: "Short but unforgettable", rating: "good" }, { label: "Part memoir, part psychology", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–5", focus: "Part 1", activity: "Read Frankl's experiences — sit with what it brings up" }, { days: "Days 6–12", focus: "Logotherapy", activity: "Read Part 2, write your current life's meaning in one sentence" }, { days: "Days 13–20", focus: "Purpose Audit", activity: "Find one area where suffering can be given meaning" }, { days: "Days 21–30", focus: "Live It", activity: "Do one thing daily that reflects your stated purpose" }] },
    { id: "tao-te-ching", title: "Tao Te Ching", author: "Lao Tzu", pages: 112, rating: 4.7, cover: "☯️", coverImg: `${OL}9780061142666-M.jpg`,
      summary: "81 short poems on existence, leadership, and living in harmony. The foundational Taoist text — endlessly re-readable and deeply calming.",
      whyThis: [{ icon: "✓", text: "Teaches wu wei — effortless, aligned action" }, { icon: "✓", text: "Every reading reveals something new" }, { icon: "✓", text: "Antidote to busyness and over-striving" }],
      tradeoffs: [{ label: "Most re-readable book on this list", rating: "good" }, { label: "Ambiguous — every reading is different", rating: "neutral" }, { label: "Extremely short", rating: "good" }, { label: "Translation matters enormously", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–5", focus: "First Read", activity: "Read all 81 verses, mark the 5 that hit hardest" }, { days: "Days 6–12", focus: "Deep Dive", activity: "Re-read your 5 marked verses slowly, one per day" }, { days: "Days 13–21", focus: "Apply", activity: "Apply wu wei to one area where you're forcing outcomes" }, { days: "Days 22–30", focus: "Return", activity: "Read it again from the start — notice what changed in you" }] },
    { id: "beyond-good-evil", title: "Beyond Good and Evil", author: "Friedrich Nietzsche", pages: 240, rating: 4.4, cover: "⚡", coverImg: `${OL}9780140445602-M.jpg`,
      summary: "Nietzsche challenges every philosophical assumption. Dense, electrifying, and one of the most influential books in Western thought.",
      whyThis: [{ icon: "✓", text: "Challenges your assumptions about morality and truth" }, { icon: "✓", text: "Teaches you to question inherited values" }, { icon: "✓", text: "Sharpens independent thinking" }],
      tradeoffs: [{ label: "One of the most influential books ever written", rating: "good" }, { label: "Difficult — needs a patient reader", rating: "bad" }, { label: "Challenges every assumption", rating: "good" }, { label: "Easy to misread without context", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "Parts 1–3", activity: "Read slowly — one aphorism at a time, journal your reaction" }, { days: "Days 9–16", focus: "Parts 4–6", activity: "Identify one belief you hold that Nietzsche would challenge" }, { days: "Days 17–23", focus: "Parts 7–9", activity: "Read with a companion guide for context" }, { days: "Days 24–30", focus: "Synthesis", activity: "Write your own 'values audit' inspired by the book" }] },
    { id: "what-doing-life", title: "What Are You Doing With Your Life?", author: "J. Krishnamurti", pages: 256, rating: 4.5, cover: "🌿", coverImg: `${OL}9781611806281-M.jpg`,
      summary: "Krishnamurti asks the questions no one dares. About fear, relationships, freedom, and what it truly means to live — not just exist.",
      whyThis: [{ icon: "✓", text: "Asks questions most people spend a lifetime avoiding" }, { icon: "✓", text: "Teaches observational awareness of your own mind" }, { icon: "✓", text: "Short, profound, endlessly re-readable" }],
      tradeoffs: [{ label: "Genuinely makes you stop and think", rating: "good" }, { label: "No answers — only better questions", rating: "neutral" }, { label: "Short and profound", rating: "good" }, { label: "Frustrating if you want conclusions", rating: "bad" }],
      learningPlan: [{ days: "Days 1–6", focus: "Read", activity: "Read the book, mark every question that unsettles you" }, { days: "Days 7–14", focus: "Sit With Questions", activity: "Spend 10 min each morning with your most uncomfortable question" }, { days: "Days 15–22", focus: "Observe", activity: "Watch your mind in one difficult conversation" }, { days: "Days 23–30", focus: "Decide", activity: "Write what you are actually doing with your life — then decide" }] },
  ],
  "critical-thinking": [
    { id: "think-again", title: "Think Again", author: "Adam Grant", pages: 307, rating: 4.6, cover: "🔄", coverImg: `${OL}9781984878106-M.jpg`, aiPick: true,
      summary: "The power of knowing what you don't know. Grant makes the case for intellectual humility and rethinking as a career superpower.",
      whyThis: [{ icon: "✓", text: "Teaches you to update beliefs with new evidence" }, { icon: "✓", text: "Practical frameworks for changing your mind gracefully" }, { icon: "✓", text: "Timely — more relevant in a fast-changing world" }],
      tradeoffs: [{ label: "Timely and genuinely useful", rating: "good" }, { label: "Grant's breezy style isn't for everyone", rating: "neutral" }, { label: "Practical frameworks for changing your mind", rating: "good" }, { label: "Some examples feel cherry-picked", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Individual Rethinking", activity: "Read Part 1, identify one belief you've held too long" }, { days: "Days 8–15", focus: "Interpersonal Rethinking", activity: "Read Part 2, try motivational interviewing in one conversation" }, { days: "Days 16–22", focus: "Collective Rethinking", activity: "Read Part 3, apply one rethinking principle to a team situation" }, { days: "Days 23–30", focus: "Build the Habit", activity: "Set up a monthly 'belief review' — what have you changed your mind about?" }] },
    { id: "clear-thinking", title: "Clear Thinking", author: "Shane Parrish", pages: 272, rating: 4.7, cover: "💎", coverImg: `${OL}9780593086117-M.jpg`,
      summary: "How to think clearly when it matters most. Parrish distills the best mental models and decision frameworks from Farnam Street.",
      whyThis: [{ icon: "✓", text: "Best modern book on decision-making under pressure" }, { icon: "✓", text: "Practical mental models — not abstract theory" }, { icon: "✓", text: "Immediately improves every important decision" }],
      tradeoffs: [{ label: "Best modern decision-making book", rating: "good" }, { label: "Familiar for Farnam Street readers", rating: "neutral" }, { label: "Every chapter is immediately applicable", rating: "good" }, { label: "Dense — rewards slow reading", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Enemies", activity: "Read Part 1, identify your biggest default thinking pattern" }, { days: "Days 8–15", focus: "Building Strength", activity: "Read Part 2, apply second-order thinking this week" }, { days: "Days 16–22", focus: "Decisions", activity: "Read Part 3, use a decision journal on one choice" }, { days: "Days 23–30", focus: "Habits", activity: "Implement one 'thinking hygiene' routine from the book" }] },
    { id: "thinking-fast-slow", title: "Thinking, Fast and Slow", author: "Daniel Kahneman", pages: 499, rating: 4.6, cover: "⚡", coverImg: `${OL}9780374533557-M.jpg`,
      summary: "A Nobel laureate's exploration of System 1 and System 2 thinking. The most thorough map of how the human mind makes decisions.",
      whyThis: [{ icon: "✓", text: "Groundbreaking science of how your mind works" }, { icon: "✓", text: "Explains every major cognitive bias with evidence" }, { icon: "✓", text: "Permanently changes how you see your own decisions" }],
      tradeoffs: [{ label: "Groundbreaking and comprehensive", rating: "good" }, { label: "Long — a serious time commitment", rating: "bad" }, { label: "Changes how you understand your own mind", rating: "good" }, { label: "Some chapters are dry", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–8", focus: "Two Systems", activity: "Read Part 1, track one System 1 error you make each day" }, { days: "Days 9–16", focus: "Heuristics & Biases", activity: "Read Part 2, add 5 biases to your decision checklist" }, { days: "Days 17–23", focus: "Overconfidence", activity: "Read Part 3, review a past decision — what did you miss?" }, { days: "Days 24–30", focus: "Choices", activity: "Read Parts 4–5, design a personal pre-mortem for your next big decision" }] },
    { id: "predictably-irrational", title: "Predictably Irrational", author: "Dan Ariely", pages: 304, rating: 4.5, cover: "🎲", coverImg: `${OL}9780061353246-M.jpg`,
      summary: "The hidden forces shaping our decisions. Ariely's experiments prove our irrationality is consistent, predictable — and exploitable.",
      whyThis: [{ icon: "✓", text: "Shows exactly where your rational thinking breaks down" }, { icon: "✓", text: "Eye-opening experiments you'll reference forever" }, { icon: "✓", text: "Helps you design better choices for yourself" }],
      tradeoffs: [{ label: "Entertaining and eye-opening", rating: "good" }, { label: "Some findings haven't fully replicated", rating: "neutral" }, { label: "Changes how you see everyday choices", rating: "good" }, { label: "Light on how to fix the biases", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–6", focus: "Free & Anchoring", activity: "Read chapters 1–4, spot anchoring in one price you see this week" }, { days: "Days 7–14", focus: "Social vs Market Norms", activity: "Read chapters 5–8, audit where you mix social and market norms" }, { days: "Days 15–22", focus: "Expectations & Ownership", activity: "Read chapters 9–12, notice the endowment effect in your own decisions" }, { days: "Days 23–30", focus: "Self-Control", activity: "Read chapters 13–15, design one environment change to help you choose better" }] },
    { id: "intelligence-trap", title: "The Intelligence Trap", author: "David Robson", pages: 352, rating: 4.3, cover: "🪤", coverImg: `${OL}9780393651423-M.jpg`,
      summary: "Why smart people make dumb decisions — and the evidence-based techniques to think more wisely regardless of IQ.",
      whyThis: [{ icon: "✓", text: "Explains why high intelligence doesn't equal good decisions" }, { icon: "✓", text: "Teaches evidence-based wisdom practices" }, { icon: "✓", text: "Humbling and practically useful at the same time" }],
      tradeoffs: [{ label: "Research-backed with surprising examples", rating: "good" }, { label: "Dense in places", rating: "neutral" }, { label: "Teaches you to spot your own blind spots", rating: "good" }, { label: "Less actionable than other books", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "The Trap", activity: "Read Part 1, identify your biggest intelligence-based blind spot" }, { days: "Days 8–15", focus: "Dysrationalia", activity: "Read Part 2, practice one rationality exercise per day" }, { days: "Days 16–22", focus: "Wisdom", activity: "Read Part 3, adopt one 'wise thinking' practice" }, { days: "Days 23–30", focus: "Apply", activity: "Use the book's framework to review one past mistake" }] },
  ],
  "self-help": [
    { id: "magic-thinking-big", title: "The Magic of Thinking Big", author: "David Schwartz", pages: 238, rating: 4.6, cover: "✨", coverImg: `${OL}9780671646788-M.jpg`, aiPick: true,
      summary: "Your success is determined by the size of your thinking. Schwartz shows how bigger beliefs lead to bigger results — with real examples.",
      whyThis: [{ icon: "✓", text: "Proves mindset determines the ceiling of your results" }, { icon: "✓", text: "Timeless and genuinely inspiring" }, { icon: "✓", text: "Practical exercises at the end of every chapter" }],
      tradeoffs: [{ label: "Timeless and genuinely inspiring", rating: "good" }, { label: "Some examples feel dated", rating: "neutral" }, { label: "Practical chapter exercises", rating: "good" }, { label: "Optimistic tone may feel unrealistic to cynics", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Think Big", activity: "Read chapters 1–4, write your biggest possible 1-year goal" }, { days: "Days 8–15", focus: "Manage Your Environment", activity: "Read chapters 5–8, audit who and what shrinks your thinking" }, { days: "Days 16–22", focus: "Think Right Toward People", activity: "Read chapters 9–11, give genuine praise to 3 people this week" }, { days: "Days 23–30", focus: "Action", activity: "Take the biggest action you've been postponing" }] },
    { id: "mindset", title: "Mindset", author: "Carol Dweck", pages: 277, rating: 4.7, cover: "🌱", coverImg: `${OL}9780345472328-M.jpg`,
      summary: "Fixed vs. growth mindset. Dweck's decades of research show that believing you can improve is the single most powerful predictor of success.",
      whyThis: [{ icon: "✓", text: "The most evidence-backed mindset book available" }, { icon: "✓", text: "Applicable to parenting, learning, and leadership" }, { icon: "✓", text: "The core idea alone changes how you respond to failure" }],
      tradeoffs: [{ label: "Research-backed with decades of data", rating: "good" }, { label: "Repetitive in the middle sections", rating: "neutral" }, { label: "The core idea changes everything", rating: "good" }, { label: "Also valuable for parents and educators", rating: "good" }],
      learningPlan: [{ days: "Days 1–7", focus: "Two Mindsets", activity: "Read Part 1, identify where you have a fixed mindset right now" }, { days: "Days 8–15", focus: "Mindset in Action", activity: "Read Parts 2–3, notice fixed mindset triggers in your week" }, { days: "Days 16–22", focus: "The Growth Path", activity: "Read Part 4, reframe one failure as a learning data point" }, { days: "Days 23–30", focus: "Change", activity: "Read Part 5, write your growth mindset declaration" }] },
    { id: "subtle-art", title: "The Subtle Art of Not Giving a F*ck", author: "Mark Manson", pages: 224, rating: 4.6, cover: "🖕", coverImg: `${OL}9780062457714-M.jpg`,
      summary: "A counterintuitive approach to a good life. Manson argues for choosing what to care about — and letting go of everything else.",
      whyThis: [{ icon: "✓", text: "Teaches you to choose your struggles deliberately" }, { icon: "✓", text: "Challenges toxic positivity with real honesty" }, { icon: "✓", text: "Funny and memorable — ideas actually stick" }],
      tradeoffs: [{ label: "Hilarious, honest, and refreshing", rating: "good" }, { label: "Profanity-heavy — not for everyone", rating: "neutral" }, { label: "Challenges toxic positivity directly", rating: "good" }, { label: "Philosophy isn't new, but delivery is unique", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–6", focus: "The Feedback Loop from Hell", activity: "Read chapters 1–3, list what you're giving too many f*cks about" }, { days: "Days 7–14", focus: "Values", activity: "Read chapters 4–6, audit whether your values are healthy" }, { days: "Days 15–21", focus: "Responsibility", activity: "Read chapters 7–8, own one thing you've been blaming others for" }, { days: "Days 22–30", focus: "The Act", activity: "Read chapter 9, do something uncomfortable that aligns with your real values" }] },
    { id: "good-vibes", title: "Good Vibes, Good Life", author: "Vex King", pages: 256, rating: 4.5, cover: "🌈", coverImg: `${OL}9781788171823-M.jpg`,
      summary: "How self-love is the key to unlocking your greatness. Vex King's story from homelessness to happiness is raw and deeply inspiring.",
      whyThis: [{ icon: "✓", text: "Teaches self-love as the root of all positive change" }, { icon: "✓", text: "King's personal story adds real credibility and weight" }, { icon: "✓", text: "Warm and accessible — no intimidating frameworks" }],
      tradeoffs: [{ label: "Warm, accessible, and uplifting", rating: "good" }, { label: "More spiritual than scientific", rating: "neutral" }, { label: "King's personal story adds weight", rating: "good" }, { label: "Light on practical frameworks", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–7", focus: "Self-Love", activity: "Read Part 1, write 10 things you genuinely love about yourself" }, { days: "Days 8–15", focus: "Your Vibe", activity: "Read Part 2, audit your daily inputs — who and what affects your energy" }, { days: "Days 16–22", focus: "Gratitude", activity: "Read Part 3, start a daily gratitude practice — 3 things per morning" }, { days: "Days 23–30", focus: "Elevate", activity: "Read Part 4, take one action toward the life you actually want" }] },
    { id: "win-inner-battles", title: "Win Your Inner Battles", author: "Darius Foroux", pages: 160, rating: 4.3, cover: "🥊", coverImg: `${OL}9798585373787-M.jpg`,
      summary: "Fear, negativity, and distraction are the real enemies. Short, direct, and cuts straight to what holds most people back from their potential.",
      whyThis: [{ icon: "✓", text: "Identifies the internal battles most people ignore" }, { icon: "✓", text: "No sugar coating — just honest, direct guidance" }, { icon: "✓", text: "Short enough to finish and immediately apply" }],
      tradeoffs: [{ label: "Short and immediately motivating", rating: "good" }, { label: "Less depth than longer alternatives", rating: "neutral" }, { label: "Direct and honest", rating: "good" }, { label: "Best as a quick reset", rating: "neutral" }],
      learningPlan: [{ days: "Days 1–4", focus: "Read", activity: "Read the full book, note your top 3 inner battles" }, { days: "Days 5–12", focus: "Battle 1", activity: "Focus on your biggest inner battle — what triggers it?" }, { days: "Days 13–21", focus: "Daily Practice", activity: "Use one tool from the book each day against your battle" }, { days: "Days 22–30", focus: "Reinforce", activity: "Write your personal 'inner battle playbook' based on what worked" }] },
  ],
};

// ─── Tiny helpers ─────────────────────────────────────────────────────────────

function AiAvatar() {
  return (
    <Avatar size="sm">
      <AvatarFallback className="bg-fuego-500 text-white text-xs font-semibold">A</AvatarFallback>
    </Avatar>
  );
}

function BookCover({ book, size }: { book: BookOption; size: "sm" | "lg" }) {
  const [err, setErr] = useState(false);
  const dim = size === "sm" ? "size-10 rounded" : "size-20 rounded-lg";
  if (!err && book.coverImg) {
    return (
      <img src={book.coverImg} alt={book.title} onError={() => setErr(true)}
        className={cn(dim, "object-cover shrink-0 bg-muted shadow-sm")} loading="lazy" />
    );
  }
  return (
    <div className={cn(dim, "flex shrink-0 items-center justify-center bg-fuego-50 text-2xl border border-border")}>
      {book.cover}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="py-1">
      <MessageGroup>
        <Message align="start">
          <MessageAvatar><AiAvatar /></MessageAvatar>
          <MessageContent>
            <Bubble variant="secondary">
              <BubbleContent>
                <div className="flex items-center gap-1 px-1 py-0.5">
                  {[0, 1, 2].map(i => (
                    <motion.span key={i} className="size-1.5 rounded-full bg-muted-foreground/60"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />
                  ))}
                </div>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      </MessageGroup>
    </div>
  );
}

// ─── Category picker ──────────────────────────────────────────────────────────

function CategoryPicker({ onPick, locked, chosen }: {
  onPick: (c: Category) => void; locked: boolean; chosen: Category | null;
}) {
  const entries = Object.entries(CATEGORIES) as [Category, typeof CATEGORIES[Category]][];
  return (
    <div className="grid grid-cols-2 gap-2 w-full max-w-md">
      {entries.map(([cat, info]) => {
        const isChosen = chosen === cat;
        return (
          <motion.button key={cat} whileTap={!locked ? { scale: 0.96 } : {}}
            disabled={locked && !isChosen} onClick={() => !locked && onPick(cat)}
            className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition-all",
              isChosen ? "border-fuego-300 bg-fuego-50 ring-1 ring-fuego-300 shadow-sm" : "border-border bg-card hover:border-fuego-200 hover:bg-fuego-50/40",
              locked && !isChosen && "cursor-default opacity-30")}>
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
              isChosen ? "bg-fuego-500 text-white border-fuego-500" : info.color)}>
              {info.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold leading-tight truncate">{info.label}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{info.description}</p>
            </div>
            {isChosen && <CheckCircle2 className="size-3.5 shrink-0 text-fuego-500" />}
          </motion.button>
        );
      })}
    </div>
  );
}

// ─── Book card ────────────────────────────────────────────────────────────────

function BookCard({ books, onPick, chosenId, locked }: {
  books: BookOption[]; onPick: (id: string) => void; chosenId: string | null; locked: boolean;
}) {
  const [hovId, setHovId] = useState<string | null>(null);
  const [tab, setTab] = useState<"why" | "tradeoffs">("why");
  const previewId = hovId ?? chosenId ?? books.find(b => b.aiPick)?.id ?? books[0].id;
  const preview = books.find(b => b.id === previewId)!;

  return (
    <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-md">
      <div className="flex items-center gap-2.5 border-b border-border bg-secondary/40 px-4 py-3">
        <BookOpen className="size-4 shrink-0 text-fuego-500" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Aria's 5 picks</p>
          <p className="text-xs text-muted-foreground">Hover to preview · click to choose</p>
        </div>
        <Badge variant="outline" className="shrink-0 border-fuego-200 bg-fuego-50 text-[10px] text-fuego-700">AI Curated</Badge>
      </div>
      <div className="flex flex-col gap-1 p-3">
        {books.map(book => {
          const isChosen = book.id === chosenId;
          const isHov = book.id === hovId;
          const isHi = isHov || (hovId === null && isChosen);
          return (
            <motion.button key={book.id} disabled={locked && !isChosen}
              onClick={() => !locked && onPick(book.id)}
              onMouseEnter={() => !locked && setHovId(book.id)}
              onMouseLeave={() => !locked && setHovId(null)}
              whileTap={!locked ? { scale: 0.985 } : {}}
              className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all",
                isChosen && "bg-fuego-50 ring-1 ring-fuego-300 shadow-sm",
                isHi && !isChosen && "bg-accent",
                !isHi && !isChosen && "hover:bg-accent/60",
                locked && !isChosen && "cursor-default opacity-40",
                locked && isChosen && "cursor-default")}>
              <BookCover book={book} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold leading-tight line-clamp-1">{book.title}</span>
                  {book.aiPick && <span className="rounded-full border border-fuego-200 bg-fuego-50 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-fuego-600 shrink-0">Top pick</span>}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{book.author} · {book.pages}p</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                <span className="text-xs font-medium text-muted-foreground">{book.rating}</span>
              </div>
              {isChosen && <CheckCircle2 className="size-4 shrink-0 text-fuego-500" />}
            </motion.button>
          );
        })}
      </div>
      <Separator />
      <AnimatePresence mode="wait">
        <motion.div key={preview.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="p-4">
          <div className="flex items-start gap-3 mb-3">
            <BookCover book={preview} size="lg" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold leading-tight">{preview.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{preview.author}</p>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <div className="flex items-center gap-1"><Star className="size-3 fill-amber-400 text-amber-400" /><span className="text-xs font-medium">{preview.rating}</span></div>
                <span className="text-xs text-muted-foreground">{preview.pages} pages</span>
                <span className="text-xs text-muted-foreground">~{Math.ceil(preview.pages / 20)} days at 20p/day</span>
              </div>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground mb-3">{preview.summary}</p>
          <div className="flex gap-1 mb-3">
            {(["why", "tradeoffs"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
                  tab === t ? "bg-fuego-500 text-white" : "bg-secondary text-muted-foreground hover:bg-accent")}>
                {t === "why" ? "Why this book" : "Trade-offs"}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {tab === "why" ? (
              <motion.div key="why" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-1.5">
                {preview.whyThis.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 text-emerald-500 font-bold text-xs shrink-0">{w.icon}</span>
                    <span className="text-xs text-foreground leading-relaxed">{w.text}</span>
                  </div>
                ))}
              </motion.div>
            ) : (
              <motion.div key="tradeoffs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col gap-1.5">
                {preview.tradeoffs.map((tf, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className={cn("size-2 shrink-0 rounded-full",
                      tf.rating === "good" && "bg-emerald-500",
                      tf.rating === "neutral" && "bg-amber-400",
                      tf.rating === "bad" && "bg-red-400")} />
                    <span className="text-xs text-muted-foreground">{tf.label}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Learning plan confirm card ───────────────────────────────────────────────

function ConfirmCard({ book, category }: { book: BookOption; category: Category }) {
  const [done, setDone] = useState<Record<number, boolean>>({});
  const completed = Object.values(done).filter(Boolean).length;
  const pct = Math.round((completed / book.learningPlan.length) * 100);

  return (
    <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-fuego-200 bg-gradient-to-b from-fuego-50/60 to-white shadow-md">
      <div className="flex items-center gap-2.5 border-b border-fuego-100 px-4 py-3">
        <CheckCircle2 className="size-4 shrink-0 text-fuego-500" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold">Decided — your 30-day plan is ready</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">{book.cover} {book.title} · {book.author}</p>
        </div>
        <Badge variant="outline" className="shrink-0 border-fuego-200 bg-fuego-50 text-[10px] text-fuego-700">
          {CATEGORIES[category].label}
        </Badge>
      </div>
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Progress</span>
          <span className="text-xs font-bold text-fuego-600">{pct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-fuego-100 overflow-hidden">
          <motion.div className="h-full rounded-full bg-fuego-500" initial={{ width: 0 }}
            animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Your 30-day roadmap</p>
        <div className="flex flex-col gap-2">
          {book.learningPlan.map((week, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.2 }}
              onClick={() => setDone(p => ({ ...p, [i]: !p[i] }))}
              className={cn("flex items-start gap-3 rounded-xl border p-3 cursor-pointer select-none transition-colors",
                done[i] ? "border-emerald-200 bg-emerald-50/60" : "border-border bg-card hover:bg-accent/50")}>
              <div className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                done[i] ? "border-emerald-500 bg-emerald-500" : "border-muted-foreground/30 bg-transparent")}>
                {done[i] && <CheckCircle2 className="size-3 text-white" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-[10px] font-bold text-fuego-600 uppercase tracking-wide">{week.days}</span>
                  <span className="text-xs font-semibold text-foreground">{week.focus}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{week.activity}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-fuego-100 px-4 py-3 bg-fuego-50/40">
        <Calendar className="size-3.5 text-fuego-500 shrink-0" />
        <p className="text-xs text-muted-foreground">Click each week to mark complete · track your progress above</p>
      </div>
    </div>
  );
}

// ─── Chat item renderer ───────────────────────────────────────────────────────

function Renderer({ item, onCat, onBook, chosenBookId, phase, chosenCat }: {
  item: ChatItem; onCat: (c: Category) => void; onBook: (id: string) => void;
  chosenBookId: string | null; phase: Phase; chosenCat: Category | null;
}) {
  if (item.type === "marker") return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-2">
      <Marker variant="separator"><MarkerContent>{item.text}</MarkerContent></Marker>
    </motion.div>
  );
  if (item.type === "typing") return <TypingIndicator />;
  if (item.type === "ai") return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="py-1">
      <MessageGroup><Message align="start">
        <MessageAvatar><AiAvatar /></MessageAvatar>
        <MessageContent><Bubble variant="secondary"><BubbleContent>{item.text}</BubbleContent></Bubble></MessageContent>
      </Message></MessageGroup>
    </motion.div>
  );
  if (item.type === "user") return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="py-1">
      <MessageGroup><Message align="end">
        <MessageAvatar>
          <Avatar size="sm"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">Y</AvatarFallback></Avatar>
        </MessageAvatar>
        <MessageContent><Bubble variant="default" align="end"><BubbleContent>{item.text}</BubbleContent></Bubble></MessageContent>
      </Message></MessageGroup>
    </motion.div>
  );
  if (item.type === "category-picker") return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.26 }} className="py-1">
      <MessageGroup><Message align="start">
        <MessageAvatar><AiAvatar /></MessageAvatar>
        <MessageContent><CategoryPicker onPick={onCat} locked={phase !== "category-select"} chosen={chosenCat} /></MessageContent>
      </Message></MessageGroup>
    </motion.div>
  );
  if (item.type === "book-card") return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="py-1">
      <MessageGroup><Message align="start">
        <MessageAvatar><AiAvatar /></MessageAvatar>
        <MessageContent><BookCard books={BOOKS[item.category]} onPick={onBook} chosenId={chosenBookId} locked={phase !== "awaiting-choice"} /></MessageContent>
      </Message></MessageGroup>
    </motion.div>
  );
  if (item.type === "ai-confirm") {
    const book = BOOKS[item.category].find(b => b.id === item.bookId)!;
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="py-1">
        <MessageGroup><Message align="start">
          <MessageAvatar><AiAvatar /></MessageAvatar>
          <MessageContent><ConfirmCard book={book} category={item.category} /></MessageContent>
        </Message></MessageGroup>
      </motion.div>
    );
  }
  return null;
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [items, setItems] = useState<ChatItem[]>([]);
  const [chosenCategory, setChosenCategory] = useState<Category | null>(null);
  const [chosenBookId, setChosenBookId] = useState<string | null>(null);
  const [userInput, setUserInput] = useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  function addTyping(id: string) { setItems(p => [...p, { type: "typing", id }]); }
  function replaceTyping(id: string, msg: ChatItem) {
    setItems(p => p.map(x => x.id === id ? msg : x));
  }

  function start() {
    setPhase("category-select");
    setItems([{ type: "marker", id: "m1", text: "Now" }]);
    addTyping("t1");
    setTimeout(() => {
      replaceTyping("t1", { type: "ai", id: "ai-1", text: "Hi, I'm Aria 👋 — your personal learning companion. I have 50 hand-picked books across 10 skills. What do you want to master?" });
      setTimeout(() => setItems(p => [...p, { type: "category-picker", id: "cat-1" }]), 600);
    }, 1200);
  }

  function pickCategory(cat: Category) {
    if (phase !== "category-select") return;
    setChosenCategory(cat);
    setPhase("ai-thinking");
    setItems(p => [...p, { type: "user", id: "u-cat", text: `I want to master ${CATEGORIES[cat].label}.` }]);
    addTyping("t2");
    setTimeout(() => {
      replaceTyping("t2", { type: "ai", id: "ai-2", text: `Great choice. ${CATEGORIES[cat].label} is one of the highest-leverage skills you can build. I've matched 5 books specifically for this — hover to preview, check the trade-offs, then click to decide.` });
      setTimeout(() => { setItems(p => [...p, { type: "book-card", id: "bc-1", category: cat }]); setPhase("awaiting-choice"); }, 500);
    }, 1400);
  }

  function pickBook(bookId: string) {
    if (phase !== "awaiting-choice" || !chosenCategory) return;
    setChosenBookId(bookId);
    setPhase("user-chose");
    const book = BOOKS[chosenCategory].find(b => b.id === bookId)!;
    setItems(p => [...p, { type: "user", id: "u-book", text: `I'll read "${book.title}".` }]);
    addTyping("t3");
    setTimeout(() => {
      replaceTyping("t3", { type: "ai", id: "ai-3", text: `Excellent — "${book.title}" is a great decision. Based on your goal of mastering ${CATEGORIES[chosenCategory!].label}, this book will ${book.whyThis[0].text.toLowerCase()}. Your personalized 30-day plan is below. Click each week to track your progress.` });
      setTimeout(() => {
        setItems(p => [...p, { type: "ai-confirm", id: "conf-1", bookId, category: chosenCategory! }]);
        setPhase("decided");
        setTimeout(() => inputRef.current?.focus(), 100);
      }, 400);
    }, 1300);
  }

  function send() {
    const text = userInput.trim();
    if (!text || phase !== "decided") return;
    setUserInput("");
    const uid = `u-${Date.now()}`;
    const tid = `t-${Date.now()}`;
    setItems(p => [...p, { type: "user", id: uid, text }]);
    addTyping(tid);
    setTimeout(() => {
      replaceTyping(tid, { type: "ai", id: `ai-f-${Date.now()}`, text: "Noted! I'll keep that in mind for your next recommendation. Happy reading 📖" });
    }, 900);
  }

  function reset() {
    setPhase("idle"); setItems([]); setChosenCategory(null); setChosenBookId(null); setUserInput("");
  }

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* Header */}
      <header className="shrink-0 border-b border-border/60 bg-background/95 backdrop-blur-sm px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-fuego-500 text-white shadow-sm">
              <BookOpen className="size-4" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight">Aria</span>
              <span className="text-muted-foreground text-sm"> · Learning Assistant</span>
            </div>
            <Badge variant="outline" className="rounded-full border-fuego-200 bg-fuego-50 text-[10px] font-semibold text-fuego-700 hidden sm:flex">
              50 Books · 10 Skills
            </Badge>
          </div>
          {phase !== "idle" && (
            <button onClick={reset} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
              <RotateCcw className="size-3" /> Start over
            </button>
          )}
        </div>
      </header>

      {/* Chat */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <MessageScrollerProvider>
          <MessageScroller className="flex-1">
            <MessageScrollerViewport>
              <MessageScrollerContent className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
                {/* Landing */}
                <AnimatePresence>
                  {phase === "idle" && (
                    <motion.div key="landing" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                      className="flex flex-col items-center text-center pt-10 pb-8">
                      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.1 }}
                        className="mb-6 flex size-20 items-center justify-center rounded-3xl bg-fuego-500 text-white shadow-lg shadow-fuego-200">
                        <Sparkles className="size-9" />
                      </motion.div>
                      <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                        className="text-3xl font-bold tracking-tight mb-2">Hi, I'm Aria 👋</motion.h1>
                      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                        className="text-base text-muted-foreground max-w-sm leading-relaxed mb-1">Your personal learning companion.</motion.p>
                      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                        className="text-lg font-semibold mb-8">What skill do you want to master?</motion.p>
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                        className="flex flex-wrap justify-center gap-2 mb-10 max-w-lg">
                        {(Object.entries(CATEGORIES) as [Category, typeof CATEGORIES[Category]][]).map(([cat, info]) => (
                          <div key={cat} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold", info.color)}>
                            {info.icon}<span>{info.label}</span>
                          </div>
                        ))}
                      </motion.div>
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                        <Button onClick={start} size="lg" className="gap-2 bg-fuego-500 text-white hover:bg-fuego-600 shadow-md shadow-fuego-200 rounded-xl px-8">
                          <Sparkles className="size-4" /> Get my recommendations <ArrowRight className="size-4" />
                        </Button>
                      </motion.div>
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
                        className="mt-10 flex items-center gap-6 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5"><BookOpen className="size-3.5 text-fuego-500" /><span>50 curated books</span></div>
                        <div className="flex items-center gap-1.5"><Brain className="size-3.5 text-fuego-500" /><span>AI-powered matching</span></div>
                        <div className="flex items-center gap-1.5"><Calendar className="size-3.5 text-fuego-500" /><span>30-day learning plans</span></div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Messages */}
                <AnimatePresence initial={false}>
                  {items.map((item, i) => (
                    <MessageScrollerItem key={item.id} scrollAnchor={i === items.length - 1}>
                      <Renderer item={item} onCat={pickCategory} onBook={pickBook}
                        chosenBookId={chosenBookId} phase={phase} chosenCat={chosenCategory} />
                    </MessageScrollerItem>
                  ))}
                </AnimatePresence>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>

        {/* Input bar */}
        <AnimatePresence>
          {phase === "decided" && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
              className="shrink-0 border-t border-border/60 bg-background px-4 py-3 sm:px-6">
              <div className="mx-auto flex max-w-2xl items-center gap-2">
                <input ref={inputRef} value={userInput} onChange={e => setUserInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && send()}
                  placeholder="Ask Aria anything about your reading plan…"
                  className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-fuego-400 focus:ring-2 focus:ring-fuego-200 transition-all" />
                <Button size="icon-sm" onClick={send} disabled={!userInput.trim()}
                  className="size-10 rounded-xl bg-fuego-500 text-white hover:bg-fuego-600 disabled:opacity-40 shadow-sm">
                  <Send className="size-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
