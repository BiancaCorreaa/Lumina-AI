import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, CheckCircle2, ChevronRight, Sparkles,
  RotateCcw, Send, Star, Brain, Flame, Target,
  DollarSign, MessageSquare, Zap, Heart,
  Lightbulb, HelpCircle, TrendingUp,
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

// ── Types ─────────────────────────────────────────────────────────────────────
type Phase = "idle" | "category-select" | "ai-thinking" | "awaiting-choice" | "user-chose" | "decided";
type Category = "productivity" | "finance" | "business" | "communication" | "human-behavior" | "discipline" | "relationship" | "philosophy" | "critical-thinking" | "self-help";
interface TradeOff { label: string; rating: "good" | "neutral" | "bad"; }
interface BookOption {
  id: string; title: string; author: string; pages: number; rating: number;
  cover: string; coverImg: string; summary: string; tradeoffs: TradeOff[]; aiPick?: boolean;
}
type ChatItem =
  | { type: "marker"; id: string; text: string }
  | { type: "ai"; id: string; text: string }
  | { type: "category-picker"; id: string }
  | { type: "user"; id: string; text: string }
  | { type: "book-card"; id: string; category: Category }
  | { type: "ai-confirm"; id: string; bookId: string; category: Category };

// ── Category meta ─────────────────────────────────────────────────────────────
const CATEGORIES: Record<Category, { label: string; icon: React.ReactNode; description: string }> = {
  "productivity":      { label: "Productivity",      icon: <Zap className="size-4"/>,           description: "Do more of what matters, cut the rest" },
  "finance":           { label: "Personal Finance",  icon: <DollarSign className="size-4"/>,    description: "Build wealth and financial freedom" },
  "business":          { label: "Business",          icon: <TrendingUp className="size-4"/>,    description: "Strategy, leadership, and execution" },
  "communication":     { label: "Communication",     icon: <MessageSquare className="size-4"/>, description: "Speak, persuade, and connect better" },
  "human-behavior":    { label: "Human Behavior",    icon: <Brain className="size-4"/>,         description: "Understand why people do what they do" },
  "discipline":        { label: "Discipline",        icon: <Flame className="size-4"/>,         description: "Mental toughness and follow-through" },
  "relationship":      { label: "Relationships",     icon: <Heart className="size-4"/>,         description: "Love, connection, and better bonds" },
  "philosophy":        { label: "Philosophy",        icon: <Lightbulb className="size-4"/>,     description: "Deep thinking about how to live" },
  "critical-thinking": { label: "Critical Thinking", icon: <Target className="size-4"/>,        description: "Think clearly and avoid mental traps" },
  "self-help":         { label: "Self Help",         icon: <HelpCircle className="size-4"/>,    description: "Mindset, confidence, and inner growth" },
};

// ── Books data ────────────────────────────────────────────────────────────────
const OL = "https://covers.openlibrary.org/b/isbn/";
const BOOKS: Record<Category, BookOption[]> = {
  productivity: [
    { id:"art-laziness", title:"The Art of Laziness", author:"Maxime Lagacé", pages:128, rating:4.1, cover:"😴", coverImg:`${OL}9781990) -M.jpg`, summary:"Stop glorifying busyness. This short manifesto argues that rest, simplicity, and doing less is the path to your best work.", tradeoffs:[{label:"Very short — done in an hour",rating:"good"},{label:"More philosophy than tactics",rating:"neutral"},{label:"Challenges hustle culture head-on",rating:"good"},{label:"Light on structure",rating:"neutral"}] },
    { id:"atomic-habits", title:"Atomic Habits", author:"James Clear", pages:320, rating:4.9, cover:"⚛️", coverImg:`${OL}9780735211292-M.jpg`, summary:"The definitive guide to building good habits and breaking bad ones through tiny 1% improvements compounded over time.", tradeoffs:[{label:"Most actionable habit book written",rating:"good"},{label:"Concepts familiar if you've read habit books",rating:"neutral"},{label:"Every chapter has a usable framework",rating:"good"},{label:"Light on deep psychology",rating:"neutral"}], aiPick:true },
    { id:"deep-work", title:"Deep Work", author:"Cal Newport", pages:296, rating:4.7, cover:"🧠", coverImg:`${OL}9781455586691-M.jpg`, summary:"The ability to focus without distraction is the superpower of the 21st century. Newport gives you rules for cultivating it.", tradeoffs:[{label:"Immediately changes how you protect your time",rating:"good"},{label:"Dense — rewards slow reading",rating:"neutral"},{label:"Life-changing for knowledge workers",rating:"good"},{label:"Can feel prescriptive",rating:"neutral"}] },
    { id:"do-it-today", title:"Do It Today", author:"Darius Foroux", pages:188, rating:4.2, cover:"📅", coverImg:`${OL}9789083004846-M.jpg`, summary:"A practical guide to overcoming procrastination and getting things done — today, not someday.", tradeoffs:[{label:"Short and immediately actionable",rating:"good"},{label:"Some ideas overlap with other productivity books",rating:"neutral"},{label:"Direct, no-nonsense writing style",rating:"good"},{label:"Less depth than longer alternatives",rating:"bad"}] },
    { id:"finish-start", title:"Finish What You Start", author:"Peter Hollins", pages:172, rating:4.3, cover:"✅", coverImg:`${OL}9781721825509-M.jpg`, summary:"Why we quit and how to stop. Hollins tackles resistance, distraction, and mental blocks to help you follow through.", tradeoffs:[{label:"Readable in one sitting",rating:"good"},{label:"Very direct with zero fluff",rating:"good"},{label:"Less depth than longer books",rating:"neutral"},{label:"Perfect if completion is your problem",rating:"good"}] },
  ],
  finance: [
    { id:"millionaire-fastlane", title:"The Millionaire Fastlane", author:"MJ DeMarco", pages:336, rating:4.7, cover:"🚀", coverImg:`${OL}9780984358106-M.jpg`, summary:"Ditch the 40-year plan. DeMarco explains why the 'get a job, save, retire at 65' script is broken and how to build wealth fast.", tradeoffs:[{label:"Paradigm-shifting and motivating",rating:"good"},{label:"Tone can feel aggressive",rating:"neutral"},{label:"Strong framework for entrepreneurial wealth",rating:"good"},{label:"Less applicable to traditional careers",rating:"neutral"}], aiPick:true },
    { id:"simple-path-wealth", title:"The Simple Path to Wealth", author:"JL Collins", pages:286, rating:4.8, cover:"📈", coverImg:`${OL}9781533667922-M.jpg`, summary:"Index funds, low fees, and time. Collins makes investing as simple as it should be — written as a letter to his daughter.", tradeoffs:[{label:"Clearest investing book for beginners",rating:"good"},{label:"US-centric advice",rating:"neutral"},{label:"Cuts through all the noise",rating:"good"},{label:"Won't satisfy advanced investors",rating:"bad"}] },
    { id:"how-get-rich", title:"How to Get Rich", author:"Felix Dennis", pages:352, rating:4.5, cover:"💷", coverImg:`${OL}9781591842453-M.jpg`, summary:"A brutally honest memoir on building wealth from a self-made multimillionaire. No theory — just raw experience and hard truths.", tradeoffs:[{label:"Refreshingly honest about the sacrifices",rating:"good"},{label:"Not a how-to manual — more a memoir",rating:"neutral"},{label:"Entertaining and impossible to put down",rating:"good"},{label:"Some advice is extreme",rating:"neutral"}] },
    { id:"psychology-money", title:"The Psychology of Money", author:"Morgan Housel", pages:256, rating:4.9, cover:"🧾", coverImg:`${OL}9780857197689-M.jpg`, summary:"Why people do weird things with money — and what to do instead. 19 short chapters on wealth, greed, and happiness.", tradeoffs:[{label:"Best modern book on money mindset",rating:"good"},{label:"Light on specific tactics",rating:"neutral"},{label:"Every chapter stands alone — easy to dip in",rating:"good"},{label:"Won't teach you to invest",rating:"neutral"}] },
    { id:"richest-man-babylon", title:"The Richest Man in Babylon", author:"George S. Clason", pages:144, rating:4.6, cover:"🏛️", coverImg:`${OL}9780451205360-M.jpg`, summary:"Ancient Babylon setting, timeless money lessons. Pay yourself first, live below your means — told through parables.", tradeoffs:[{label:"Timeless principles still work today",rating:"good"},{label:"Archaic language takes getting used to",rating:"neutral"},{label:"Short and memorable",rating:"good"},{label:"Very basic — not for experienced investors",rating:"bad"}] },
  ],
  business: [
    { id:"next-five-moves", title:"Your Next Five Moves", author:"Patrick Bet-David", pages:320, rating:4.6, cover:"♟️", coverImg:`${OL}9781982154813-M.jpg`, summary:"Think like a chess grandmaster in business. Patrick Bet-David teaches you to strategize five moves ahead in entrepreneurship and leadership.", tradeoffs:[{label:"Practical strategic framework",rating:"good"},{label:"Best for entrepreneurs and founders",rating:"good"},{label:"Less useful for corporate employees",rating:"neutral"},{label:"Engaging storytelling style",rating:"good"}], aiPick:true },
    { id:"diary-ceo", title:"The Diary of a CEO", author:"Steven Bartlett", pages:384, rating:4.7, cover:"📓", coverImg:`${OL}9780593539521-M.jpg`, summary:"33 laws of business and life from the Dragons' Den star and founder. Raw, personal, and packed with hard-won insight.", tradeoffs:[{label:"Honest and deeply personal",rating:"good"},{label:"Some laws work better than others",rating:"neutral"},{label:"Great for aspiring entrepreneurs",rating:"good"},{label:"Broad — not deep on any one topic",rating:"neutral"}] },
    { id:"personal-mba", title:"The Personal MBA", author:"Josh Kaufman", pages:464, rating:4.5, cover:"🎓", coverImg:`${OL}9781591845799-M.jpg`, summary:"Everything an MBA teaches you — in one book, for a fraction of the cost and time. A complete business education.", tradeoffs:[{label:"Encyclopedic business reference",rating:"good"},{label:"Very long — best used as a reference",rating:"neutral"},{label:"Saves you $100k in tuition",rating:"good"},{label:"Lacks depth on any single topic",rating:"neutral"}] },
    { id:"good-to-great", title:"Good to Great", author:"Jim Collins", pages:320, rating:4.6, cover:"🏆", coverImg:`${OL}9780066620992-M.jpg`, summary:"Why some companies make the leap to greatness and others don't. Based on 5 years of research across 1,435 Fortune 500 companies.", tradeoffs:[{label:"Rigorous research-backed framework",rating:"good"},{label:"Some featured companies have since declined",rating:"bad"},{label:"The Hedgehog Concept alone is worth it",rating:"good"},{label:"Slow start but pays off",rating:"neutral"}] },
    { id:"harvard-business", title:"HBR's 10 Must Reads", author:"Harvard Business Review", pages:352, rating:4.4, cover:"📚", coverImg:`${OL}9781422133446-M.jpg`, summary:"The best articles from Harvard Business Review on leadership, strategy, and management — curated into one essential volume.", tradeoffs:[{label:"World-class thinking on business",rating:"good"},{label:"Academic tone",rating:"neutral"},{label:"Covers many topics in one place",rating:"good"},{label:"Best for managers and leaders",rating:"neutral"}] },
  ],
  communication: [
    { id:"talk-like-ted", title:"Talk Like TED", author:"Carmine Gallo", pages:272, rating:4.5, cover:"🎤", coverImg:`${OL}9781250061539-M.jpg`, summary:"The 9 public-speaking secrets of the world's top minds — drawn from analysis of 500 TED Talks and interviews with top speakers.", tradeoffs:[{label:"Practical and immediately applicable",rating:"good"},{label:"Best for people who present or speak",rating:"good"},{label:"Some examples feel repetitive",rating:"neutral"},{label:"Less useful for written communication",rating:"neutral"}] },
    { id:"communication-book", title:"The Communication Book", author:"Mikael Krogerus", pages:192, rating:4.3, cover:"💬", coverImg:`${OL}9780393652413-M.jpg`, summary:"44 communication models in one slim volume — from Socrates to modern psychology. Visual, fast, and surprisingly deep.", tradeoffs:[{label:"Fast to read — one model per page",rating:"good"},{label:"Very broad — not deep on any single model",rating:"neutral"},{label:"Great reference to return to",rating:"good"},{label:"Better as a supplement than a standalone",rating:"neutral"}] },
    { id:"win-friends", title:"How to Win Friends and Influence People", author:"Dale Carnegie", pages:291, rating:4.7, cover:"🤝", coverImg:`${OL}9780671027032-M.jpg`, summary:"The original people skills book. Carnegie's principles for making friends, handling disagreements, and leading people remain unmatched 80 years later.", tradeoffs:[{label:"Foundational — still the best of its kind",rating:"good"},{label:"Language and examples feel dated",rating:"neutral"},{label:"Every principle is actionable",rating:"good"},{label:"Some feel the approach is manipulative",rating:"bad"}], aiPick:true },
    { id:"crucial-conversations", title:"Crucial Conversations", author:"Kerry Patterson", pages:272, rating:4.6, cover:"🗣️", coverImg:`${OL}9780071771320-M.jpg`, summary:"How to handle high-stakes conversations when emotions run high and opinions differ. The go-to book for difficult dialogue.", tradeoffs:[{label:"Essential for managers and leaders",rating:"good"},{label:"Dense with frameworks",rating:"neutral"},{label:"Changes how you handle conflict",rating:"good"},{label:"Takes practice to apply",rating:"neutral"}] },
    { id:"never-split-diff", title:"Never Split the Difference", author:"Chris Voss", pages:288, rating:4.8, cover:"🔍", coverImg:`${OL}9780062407801-M.jpg`, summary:"FBI hostage negotiator teaches you negotiation. Tactical empathy, mirroring, and the 'no' technique work in every conversation.", tradeoffs:[{label:"Most practical negotiation book available",rating:"good"},{label:"Engaging thriller-like writing",rating:"good"},{label:"FBI examples don't always translate",rating:"neutral"},{label:"Some tactics need practice to feel natural",rating:"neutral"}] },
  ],
  "human-behavior": [
    { id:"48-laws-power", title:"The 48 Laws of Power", author:"Robert Greene", pages:452, rating:4.6, cover:"👑", coverImg:`${OL}9780140280197-M.jpg`, summary:"A ruthless study of power drawn from 3,000 years of history. Whether you follow the laws or defend against them, you need to know them.", tradeoffs:[{label:"Unmatched depth on power dynamics",rating:"good"},{label:"Amoral — can be used for good or ill",rating:"neutral"},{label:"Every law has a historical example",rating:"good"},{label:"Very long — best read slowly",rating:"neutral"}] },
    { id:"laws-human-nature", title:"The Laws of Human Nature", author:"Robert Greene", pages:624, rating:4.7, cover:"🔮", coverImg:`${OL}9780525428145-M.jpg`, summary:"Greene's most comprehensive work. 18 laws explaining why people behave as they do — and how to use that knowledge wisely.", tradeoffs:[{label:"Deepest book on human psychology",rating:"good"},{label:"Extremely long — a serious commitment",rating:"bad"},{label:"Changes how you read people",rating:"good"},{label:"Dense with historical examples",rating:"neutral"}], aiPick:true },
    { id:"art-thinking-clearly", title:"The Art of Thinking Clearly", author:"Rolf Dobelli", pages:384, rating:4.4, cover:"🔭", coverImg:`${OL}9780062219695-M.jpg`, summary:"99 cognitive biases explained simply. A catalogue of the ways your brain tricks you — and how to think around them.", tradeoffs:[{label:"One bias per chapter — easy to dip in",rating:"good"},{label:"Broad but shallow on each bias",rating:"neutral"},{label:"Immediately makes you a better thinker",rating:"good"},{label:"No overarching framework",rating:"neutral"}] },
    { id:"influence", title:"Influence", author:"Robert Cialdini", pages:336, rating:4.7, cover:"🧲", coverImg:`${OL}9780061241895-M.jpg`, summary:"The 7 principles of persuasion — reciprocity, commitment, social proof, authority, liking, scarcity, and unity. The bible of influence.", tradeoffs:[{label:"Most cited book in marketing and sales",rating:"good"},{label:"Research-backed with real experiments",rating:"good"},{label:"Some examples feel dated",rating:"neutral"},{label:"Can feel manipulative if misused",rating:"bad"}] },
    { id:"surrounded-idiots", title:"Surrounded by Idiots", author:"Thomas Erikson", pages:304, rating:4.3, cover:"🎭", coverImg:`${OL}9781250179463-M.jpg`, summary:"The four personality types (DISC model) and how to communicate with each. Learn why other people aren't idiots — just different.", tradeoffs:[{label:"Practical and immediately applicable",rating:"good"},{label:"DISC model is oversimplified",rating:"bad"},{label:"Fun and easy to read",rating:"good"},{label:"Helps explain frustrating colleagues",rating:"good"}] },
  ],
  discipline: [
    { id:"cant-hurt-me", title:"Can't Hurt Me", author:"David Goggins", pages:364, rating:4.9, cover:"🔥", coverImg:`${OL}9781544512273-M.jpg`, summary:"From abused kid to Navy SEAL to ultra-athlete. Goggins' story is brutal, honest, and the most intense motivational book ever written.", tradeoffs:[{label:"Will light a fire under you",rating:"good"},{label:"Graphic and confrontational",rating:"neutral"},{label:"The 40% Rule alone is worth the read",rating:"good"},{label:"Extreme path — hard to directly apply",rating:"neutral"}], aiPick:true },
    { id:"discipline-freedom", title:"Discipline Equals Freedom", author:"Jocko Willink", pages:240, rating:4.7, cover:"⚔️", coverImg:`${OL}9781250156945-M.jpg`, summary:"Navy SEAL commander on discipline, ownership, and mental toughness. Short, punchy, and relentless.", tradeoffs:[{label:"No fluff — every page is actionable",rating:"good"},{label:"Militant tone not for everyone",rating:"neutral"},{label:"Gets you out of bed earlier",rating:"good"},{label:"Repetitive theme throughout",rating:"neutral"}] },
    { id:"living-with-seal", title:"Living with a SEAL", author:"Jesse Itzler", pages:256, rating:4.5, cover:"💪", coverImg:`${OL}9781455534623-M.jpg`, summary:"A billionaire hires Goggins to live in his home for a month and train him. Hilarious, inspiring, and eye-opening.", tradeoffs:[{label:"Hilarious and motivating at the same time",rating:"good"},{label:"More memoir than self-help manual",rating:"neutral"},{label:"Fast and fun to read",rating:"good"},{label:"Light on transferable frameworks",rating:"neutral"}] },
    { id:"make-your-bed", title:"Make Your Bed", author:"Admiral William McRaven", pages:144, rating:4.6, cover:"🛏️", coverImg:`${OL}9781455570249-M.jpg`, summary:"10 life lessons from Navy SEAL training. Start with making your bed — small wins build momentum for big ones.", tradeoffs:[{label:"Short — done in one sitting",rating:"good"},{label:"Simple lessons with big impact",rating:"good"},{label:"Military framing may not resonate with all",rating:"neutral"},{label:"Very short on depth",rating:"bad"}] },
    { id:"power-discipline", title:"The Power of Discipline", author:"Daniel Walter", pages:196, rating:4.4, cover:"🎯", coverImg:`${OL}9781647800772-M.jpg`, summary:"How to use self-control and mental toughness to achieve your goals. A practical framework for building iron discipline.", tradeoffs:[{label:"Practical and well-structured",rating:"good"},{label:"Covers similar ground to other discipline books",rating:"neutral"},{label:"Good entry point for the topic",rating:"good"},{label:"Less compelling than Goggins or Jocko",rating:"neutral"}] },
  ],
  relationship: [
    { id:"how-adult", title:"How to Adult in Relationships", author:"David Richo", pages:240, rating:4.4, cover:"💛", coverImg:`${OL}9781590304570-M.jpg`, summary:"The five A's — attention, acceptance, appreciation, affection, and allowing — and how to give and receive them in adult relationships.", tradeoffs:[{label:"Thoughtful and emotionally intelligent",rating:"good"},{label:"Dense psychological language",rating:"neutral"},{label:"Changes how you show up in relationships",rating:"good"},{label:"Better for self-reflection than quick tips",rating:"neutral"}] },
    { id:"how-not-die-alone", title:"How to Not Die Alone", author:"Logan Ury", pages:320, rating:4.5, cover:"💙", coverImg:`${OL}9781982120146-M.jpg`, summary:"A behavioral scientist and dating coach exposes the three bad dating tendencies and gives a science-backed guide to finding lasting love.", tradeoffs:[{label:"Research-backed and refreshingly honest",rating:"good"},{label:"Best for singles actively dating",rating:"neutral"},{label:"Practical exercises you can use immediately",rating:"good"},{label:"Less useful if you're already in a relationship",rating:"neutral"}], aiPick:true },
    { id:"how-be-single", title:"How to Be Single and Happy", author:"Jennifer Taitz", pages:288, rating:4.3, cover:"🌸", coverImg:`${OL}9780143130864-M.jpg`, summary:"DBT-based strategies for living a full, meaningful life without waiting for a partner to make you complete.", tradeoffs:[{label:"Evidence-based and compassionate",rating:"good"},{label:"Therapeutic tone — not everyone's style",rating:"neutral"},{label:"Empowering regardless of relationship status",rating:"good"},{label:"Some exercises feel clinical",rating:"neutral"}] },
    { id:"men-mars-women-venus", title:"Men Are from Mars, Women Are from Venus", author:"John Gray", pages:336, rating:4.3, cover:"🪐", coverImg:`${OL}9780060574215-M.jpg`, summary:"The classic on gender differences in relationships. Understanding how men and women communicate differently transforms partnerships.", tradeoffs:[{label:"Genuinely explains many relationship frustrations",rating:"good"},{label:"Binary gender framing feels dated",rating:"bad"},{label:"Widely read — great for shared reference",rating:"good"},{label:"Oversimplifies complex dynamics",rating:"neutral"}] },
    { id:"closer-to-love", title:"Closer to Love", author:"Vex King", pages:256, rating:4.6, cover:"❤️", coverImg:`${OL}9781529000993-M.jpg`, summary:"How to attract the relationships you want by becoming who you need to be. Self-love as the foundation of all great relationships.", tradeoffs:[{label:"Warm, accessible, and deeply encouraging",rating:"good"},{label:"More spiritual than scientific",rating:"neutral"},{label:"Beautiful writing style",rating:"good"},{label:"Light on practical steps",rating:"neutral"}] },
  ],
  philosophy: [
    { id:"beyond-good-evil", title:"Beyond Good and Evil", author:"Friedrich Nietzsche", pages:240, rating:4.4, cover:"⚡", coverImg:`${OL}9780140445602-M.jpg`, summary:"Nietzsche's critique of past philosophers and challenge to rethink morality, truth, and the will to power. Dense but electrifying.", tradeoffs:[{label:"One of the most influential books ever written",rating:"good"},{label:"Difficult — needs a patient reader",rating:"bad"},{label:"Challenges every assumption you have",rating:"good"},{label:"Easy to misread without context",rating:"neutral"}] },
    { id:"meditations", title:"Meditations", author:"Marcus Aurelius", pages:256, rating:4.8, cover:"🏛️", coverImg:`${OL}9780812968255-M.jpg`, summary:"Private notes of a Roman emperor to himself on Stoic philosophy. The most practical philosophy book ever written — still perfect after 2,000 years.", tradeoffs:[{label:"Timeless wisdom you can open to any page",rating:"good"},{label:"Short entries — ideal for daily reading",rating:"good"},{label:"Translation quality varies greatly",rating:"neutral"},{label:"No narrative arc — not a front-to-back read",rating:"neutral"}], aiPick:true },
    { id:"what-doing-life", title:"What Are You Doing With Your Life?", author:"J. Krishnamurti", pages:256, rating:4.5, cover:"🌿", coverImg:`${OL}9781611806281-M.jpg`, summary:"Krishnamurti asks the questions no one else dares. About fear, relationships, freedom, and what it means to truly live.", tradeoffs:[{label:"Genuinely makes you stop and think",rating:"good"},{label:"No answers — only better questions",rating:"neutral"},{label:"Short and profound",rating:"good"},{label:"Frustrating if you want conclusions",rating:"bad"}] },
    { id:"tao-te-ching", title:"Tao Te Ching", author:"Lao Tzu", pages:112, rating:4.7, cover:"☯️", coverImg:`${OL}9780061142666-M.jpg`, summary:"81 short poems on the nature of existence, leadership, and living in harmony. The foundational text of Taoism — endlessly re-readable.", tradeoffs:[{label:"Most re-readable book on this list",rating:"good"},{label:"Ambiguous — every reading reveals something new",rating:"neutral"},{label:"Extremely short",rating:"good"},{label:"Translation matters enormously",rating:"neutral"}] },
    { id:"mans-search-meaning", title:"Man's Search for Meaning", author:"Viktor Frankl", pages:165, rating:4.9, cover:"🕯️", coverImg:`${OL}9780807014271-M.jpg`, summary:"Holocaust survivor and psychiatrist explains how finding meaning — even in suffering — is the key to human resilience and purpose.", tradeoffs:[{label:"One of the most important books ever written",rating:"good"},{label:"Deeply moving — emotionally demanding",rating:"neutral"},{label:"Short but unforgettable",rating:"good"},{label:"Part memoir, part psychology — unique hybrid",rating:"neutral"}] },
  ],
  "critical-thinking": [
    { id:"intelligence-trap", title:"The Intelligence Trap", author:"David Robson", pages:352, rating:4.3, cover:"🪤", coverImg:`${OL}9780393651423-M.jpg`, summary:"Why smart people make dumb decisions — and the evidence-based techniques to think more wisely.", tradeoffs:[{label:"Research-backed with surprising examples",rating:"good"},{label:"Dense in places",rating:"neutral"},{label:"Teaches you to spot your own blind spots",rating:"good"},{label:"Less actionable than other books",rating:"neutral"}] },
    { id:"predictably-irrational", title:"Predictably Irrational", author:"Dan Ariely", pages:304, rating:4.5, cover:"🎲", coverImg:`${OL}9780061353246-M.jpg`, summary:"The hidden forces that shape our decisions. Ariely's experiments reveal that our irrationality is consistent and predictable.", tradeoffs:[{label:"Entertaining and eye-opening",rating:"good"},{label:"Some findings haven't fully replicated",rating:"neutral"},{label:"Changes how you see everyday choices",rating:"good"},{label:"Light on how to fix the biases",rating:"neutral"}] },
    { id:"think-again", title:"Think Again", author:"Adam Grant", pages:307, rating:4.6, cover:"🔄", coverImg:`${OL}9781984878106-M.jpg`, summary:"The power of knowing what you don't know. Grant makes the case for intellectual humility and rethinking as a superpower.", tradeoffs:[{label:"Timely and genuinely useful",rating:"good"},{label:"Grant's breezy style isn't for everyone",rating:"neutral"},{label:"Practical frameworks for changing your mind",rating:"good"},{label:"Some examples feel cherry-picked",rating:"neutral"}], aiPick:true },
    { id:"clear-thinking", title:"Clear Thinking", author:"Shane Parrish", pages:272, rating:4.7, cover:"💎", coverImg:`${OL}9780593086117-M.jpg`, summary:"How to think clearly when it matters most. Parrish distills mental models and decision-making frameworks from Farnam Street.", tradeoffs:[{label:"Best modern book on decision-making",rating:"good"},{label:"Covers familiar ground for Farnam Street readers",rating:"neutral"},{label:"Every chapter is immediately applicable",rating:"good"},{label:"Dense — rewards slow reading",rating:"neutral"}] },
    { id:"thinking-fast-slow", title:"Thinking, Fast and Slow", author:"Daniel Kahneman", pages:499, rating:4.6, cover:"⚡", coverImg:`${OL}9780374533557-M.jpg`, summary:"A Nobel laureate's life work on System 1 and System 2 thinking. The most thorough exploration of how the mind makes decisions.", tradeoffs:[{label:"Groundbreaking and comprehensive",rating:"good"},{label:"Long — a serious time commitment",rating:"bad"},{label:"Changes how you understand your own mind",rating:"good"},{label:"Some chapters are dry",rating:"neutral"}] },
  ],
  "self-help": [
    { id:"win-inner-battles", title:"Win Your Inner Battles", author:"Darius Foroux", pages:160, rating:4.3, cover:"🥊", coverImg:`${OL}9798585373787-M.jpg`, summary:"Fear, negativity, and distraction are the real enemies. Short, direct, and cuts straight to what holds people back.", tradeoffs:[{label:"Short and immediately motivating",rating:"good"},{label:"Less depth than longer alternatives",rating:"neutral"},{label:"Direct and honest — no sugar coating",rating:"good"},{label:"Best as a quick reset, not deep study",rating:"neutral"}] },
    { id:"magic-thinking-big", title:"The Magic of Thinking Big", author:"David Schwartz", pages:238, rating:4.6, cover:"✨", coverImg:`${OL}9780671646788-M.jpg`, summary:"Your success is determined by the size of your thinking. Schwartz shows how bigger beliefs lead to bigger results — backed by real examples.", tradeoffs:[{label:"Timeless and genuinely inspiring",rating:"good"},{label:"Some examples feel dated",rating:"neutral"},{label:"Practical exercises at the end of each chapter",rating:"good"},{label:"Optimistic tone may feel unrealistic to cynics",rating:"neutral"}], aiPick:true },
    { id:"subtle-art", title:"The Subtle Art of Not Giving a F*ck", author:"Mark Manson", pages:224, rating:4.6, cover:"🖕", coverImg:`${OL}9780062457714-M.jpg`, summary:"A counterintuitive approach to living a good life. Manson argues for choosing what to care about — and letting go of everything else.", tradeoffs:[{label:"Hilarious, honest, and refreshing",rating:"good"},{label:"Profanity-heavy — not for everyone",rating:"neutral"},{label:"Challenges toxic positivity directly",rating:"good"},{label:"Philosophy isn't new, but delivery is unique",rating:"neutral"}] },
    { id:"mindset", title:"Mindset", author:"Carol Dweck", pages:277, rating:4.7, cover:"🌱", coverImg:`${OL}9780345472328-M.jpg`, summary:"Fixed vs. growth mindset. Dweck's research shows that believing you can improve is the single most powerful predictor of success.", tradeoffs:[{label:"Research-backed with decades of data",rating:"good"},{label:"Repetitive in the middle sections",rating:"neutral"},{label:"The core idea changes everything",rating:"good"},{label:"Better for parents and educators too",rating:"good"}] },
    { id:"good-vibes", title:"Good Vibes, Good Life", author:"Vex King", pages:256, rating:4.5, cover:"🌈", coverImg:`${OL}9781788171823-M.jpg`, summary:"How self-love is the key to unlocking your greatness. Vex King's story from homelessness to happiness is raw and inspiring.", tradeoffs:[{label:"Warm, accessible, and uplifting",rating:"good"},{label:"More spiritual than scientific",rating:"neutral"},{label:"King's personal story adds real weight",rating:"good"},{label:"Light on practical frameworks",rating:"neutral"}] },
  ],
};

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [items, setItems] = useState<ChatItem[]>([]);
  const [chosenCategory, setChosenCategory] = useState<Category | null>(null);
  const [chosenBookId, setChosenBookId] = useState<string | null>(null);
  const [userInput, setUserInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function start() {
    setPhase("category-select");
    setItems([{ type: "marker", id: "m1", text: "Now" }]);
    setTimeout(() => setItems(p => [...p, { type: "ai", id: "ai-1", text: "Hey! I'm Aria — your reading companion. I have 50 books across 10 skills. What do you want to master?" }]), 600);
    setTimeout(() => setItems(p => [...p, { type: "category-picker", id: "cat-1" }]), 1500);
  }

  function pickCategory(cat: Category) {
    if (phase !== "category-select") return;
    setChosenCategory(cat);
    setPhase("ai-thinking");
    setItems(p => [...p, { type: "user", id: "u-cat", text: `${CATEGORIES[cat].label} — ${CATEGORIES[cat].description}.` }]);
    setTimeout(() => setItems(p => [...p, { type: "ai", id: "ai-2", text: `Great choice. Here are my 5 picks for ${CATEGORIES[cat].label}. Hover any book to see the trade-offs, then click to decide.` }]), 900);
    setTimeout(() => { setItems(p => [...p, { type: "book-card", id: "bc-1", category: cat }]); setPhase("awaiting-choice"); }, 2000);
  }

  function pickBook(bookId: string) {
    if (phase !== "awaiting-choice" || !chosenCategory) return;
    setChosenBookId(bookId);
    setPhase("user-chose");
    const book = BOOKS[chosenCategory].find(b => b.id === bookId)!;
    setItems(p => [...p, { type: "user", id: "u-book", text: `I'll read "${book.title}".` }]);
    setTimeout(() => { setItems(p => [...p, { type: "ai-confirm", id: "conf-1", bookId, category: chosenCategory! }]); setPhase("decided"); setTimeout(() => inputRef.current?.focus(), 100); }, 1000);
  }

  function send() {
    const text = userInput.trim();
    if (!text || phase !== "decided") return;
    setUserInput("");
    setItems(p => [...p, { type: "user", id: `u-${Date.now()}`, text }]);
    setTimeout(() => setItems(p => [...p, { type: "ai", id: `ai-f-${Date.now()}`, text: "Noted! I'll keep that in mind for your next pick. Happy reading 📖" }]), 800);
  }

  function reset() { setPhase("idle"); setItems([]); setChosenCategory(null); setChosenBookId(null); setUserInput(""); }

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="shrink-0 border-b border-border/60 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-full bg-fuego-500 text-white"><BookOpen className="size-3.5"/></div>
            <span className="font-semibold text-sm">Aria Reads</span>
            <Badge variant="outline" className="rounded-full border-fuego-200 bg-fuego-50 text-[10px] font-medium text-fuego-700">50 Books · 10 Skills</Badge>
          </div>
          {phase !== "idle" && <button onClick={reset} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><RotateCcw className="size-3"/>Reset</button>}
        </div>
      </header>
      <div className="flex flex-1 flex-col overflow-hidden">
        <MessageScrollerProvider>
          <MessageScroller className="flex-1">
            <MessageScrollerViewport>
              <MessageScrollerContent className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
                <AnimatePresence>
                  {phase === "idle" && (
                    <motion.div key="empty" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="flex flex-col items-center justify-center py-20 text-center">
                      <div className="mb-5 text-5xl">📚</div>
                      <h1 className="mb-2 font-bold text-2xl">50 Books to Master 10 Skills</h1>
                      <p className="mb-8 max-w-sm text-sm leading-relaxed text-muted-foreground">Tell Aria what skill you want to build. She'll recommend the best 5 books with honest trade-offs so you can decide with confidence.</p>
                      <Button onClick={start} className="gap-2 bg-fuego-500 text-white hover:bg-fuego-600"><Sparkles className="size-4"/>Find my next book<ChevronRight className="size-4"/></Button>
                    </motion.div>
                  )}
                </AnimatePresence>
                <AnimatePresence initial={false}>
                  {items.map((item, i) => (
                    <MessageScrollerItem key={item.id} scrollAnchor={i === items.length - 1}>
                      <Renderer item={item} onCat={pickCategory} onBook={pickBook} chosenBookId={chosenBookId} phase={phase} chosenCat={chosenCategory}/>
                    </MessageScrollerItem>
                  ))}
                </AnimatePresence>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton/>
          </MessageScroller>
        </MessageScrollerProvider>
        <AnimatePresence>
          {phase === "decided" && (
            <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:12}} className="shrink-0 border-t border-border/60 bg-background px-4 py-3 sm:px-6">
              <div className="mx-auto flex max-w-2xl items-center gap-2">
                <input ref={inputRef} value={userInput} onChange={e=>setUserInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Any thoughts on the pick…" className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"/>
                <Button size="icon-sm" onClick={send} disabled={!userInput.trim()} className="bg-fuego-500 text-white hover:bg-fuego-600 disabled:opacity-40"><Send className="size-4"/></Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Renderer ──────────────────────────────────────────────────────────────────
function Renderer({item,onCat,onBook,chosenBookId,phase,chosenCat}:{item:ChatItem;onCat:(c:Category)=>void;onBook:(id:string)=>void;chosenBookId:string|null;phase:Phase;chosenCat:Category|null}) {
  if (item.type==="marker") return <motion.div initial={{opacity:0}} animate={{opacity:1}} className="py-2"><Marker variant="separator"><MarkerContent>{item.text}</MarkerContent></Marker></motion.div>;
  if (item.type==="ai") return (
    <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.22}} className="py-1">
      <MessageGroup><Message align="start"><MessageAvatar><AiAvatar/></MessageAvatar><MessageContent><Bubble variant="secondary"><BubbleContent>{item.text}</BubbleContent></Bubble></MessageContent></Message></MessageGroup>
    </motion.div>
  );
  if (item.type==="user") return (
    <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.2}} className="py-1">
      <MessageGroup><Message align="end"><MessageAvatar><Avatar size="sm"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">Y</AvatarFallback></Avatar></MessageAvatar><MessageContent><Bubble variant="default" align="end"><BubbleContent>{item.text}</BubbleContent></Bubble></MessageContent></Message></MessageGroup>
    </motion.div>
  );
  if (item.type==="category-picker") return (
    <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:0.26}} className="py-1">
      <MessageGroup><Message align="start"><MessageAvatar><AiAvatar/></MessageAvatar><MessageContent><CategoryPicker onPick={onCat} locked={phase!=="category-select"} chosen={chosenCat}/></MessageContent></Message></MessageGroup>
    </motion.div>
  );
  if (item.type==="book-card") return (
    <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:0.28}} className="py-1">
      <MessageGroup><Message align="start"><MessageAvatar><AiAvatar/></MessageAvatar><MessageContent><BookCard books={BOOKS[item.category]} onPick={onBook} chosenId={chosenBookId} locked={phase!=="awaiting-choice"}/></MessageContent></Message></MessageGroup>
    </motion.div>
  );
  if (item.type==="ai-confirm") {
    const book = BOOKS[item.category].find(b=>b.id===item.bookId)!;
    return (
      <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.25}} className="py-1">
        <MessageGroup><Message align="start"><MessageAvatar><AiAvatar/></MessageAvatar><MessageContent><ConfirmCard book={book}/></MessageContent></Message></MessageGroup>
      </motion.div>
    );
  }
  return null;
}

function AiAvatar() {
  return <Avatar size="sm"><AvatarFallback className="bg-fuego-500 text-white text-xs font-semibold">A</AvatarFallback></Avatar>;
}

// ── Category picker ───────────────────────────────────────────────────────────
function CategoryPicker({onPick,locked,chosen}:{onPick:(c:Category)=>void;locked:boolean;chosen:Category|null}) {
  const entries = Object.entries(CATEGORIES) as [Category, typeof CATEGORIES[Category]][];
  return (
    <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
      {entries.map(([cat,info]) => {
        const isChosen = chosen===cat;
        return (
          <motion.button key={cat} whileTap={!locked?{scale:0.97}:{}} disabled={locked&&!isChosen} onClick={()=>!locked&&onPick(cat)}
            className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors",
              isChosen?"border-fuego-300 bg-fuego-50 ring-1 ring-fuego-300":"border-border bg-card hover:bg-accent",
              locked&&!isChosen&&"cursor-default opacity-40")}>
            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",isChosen?"bg-fuego-500 text-white":"bg-secondary text-muted-foreground")}>{info.icon}</span>
            <div className="min-w-0"><p className="text-xs font-semibold truncate">{info.label}</p></div>
            {isChosen&&<CheckCircle2 className="ml-auto size-3.5 shrink-0 text-fuego-500"/>}
          </motion.button>
        );
      })}
    </div>
  );
}

// ── Book card ─────────────────────────────────────────────────────────────────
function BookCard({books,onPick,chosenId,locked}:{books:BookOption[];onPick:(id:string)=>void;chosenId:string|null;locked:boolean}) {
  const [hovId,setHovId] = useState<string|null>(null);
  const previewId = hovId??chosenId??books.find(b=>b.aiPick)?.id??books[0].id;
  const preview = books.find(b=>b.id===previewId)!;
  return (
    <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <BookOpen className="size-4 shrink-0 text-fuego-500"/>
        <div className="flex-1 min-w-0"><p className="text-sm font-semibold">5 picks for you</p><p className="mt-0.5 text-xs text-muted-foreground">Hover to preview · click to decide</p></div>
        <Badge variant="outline" className="shrink-0 border-fuego-200 bg-fuego-50 text-[10px] text-fuego-700">Aria's picks</Badge>
      </div>
      <div className="flex flex-col gap-1 p-3">
        {books.map(book => {
          const isChosen=book.id===chosenId; const isHov=book.id===hovId; const isHi=isHov||(hovId===null&&isChosen);
          return (
            <motion.button key={book.id} disabled={locked&&!isChosen} onClick={()=>!locked&&onPick(book.id)} onMouseEnter={()=>!locked&&setHovId(book.id)} onMouseLeave={()=>!locked&&setHovId(null)} whileTap={!locked?{scale:0.985}:{}}
              className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                isChosen&&"bg-fuego-50 ring-1 ring-fuego-300", isHi&&!isChosen&&"bg-accent", !isHi&&!isChosen&&"hover:bg-accent/50",
                locked&&!isChosen&&"cursor-default opacity-40", locked&&isChosen&&"cursor-default")}>
              <BookCover book={book} size="sm"/>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-medium leading-tight line-clamp-1">{book.title}</span>
                  {book.aiPick&&<span className="rounded-full border border-fuego-200 bg-fuego-50 px-1.5 py-0.5 text-[10px] font-medium leading-none text-fuego-600 shrink-0">Top pick</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{book.author} · {book.pages}p</p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0"><Star className="size-3 fill-amber-400 text-amber-400"/><span className="text-xs text-muted-foreground">{book.rating}</span></div>
              {isChosen&&<CheckCircle2 className="size-4 shrink-0 text-fuego-500"/>}
            </motion.button>
          );
        })}
      </div>
      <Separator/>
      <AnimatePresence mode="wait">
        <motion.div key={preview.id} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:0.16}} className="px-4 py-3">
          <div className="flex items-start gap-3 mb-2">
            <BookCover book={preview} size="lg"/>
            <div><p className="text-sm font-semibold leading-tight">{preview.title}</p><p className="text-xs text-muted-foreground mt-0.5">{preview.author} · {preview.pages} pages</p><div className="flex items-center gap-1 mt-1"><Star className="size-3 fill-amber-400 text-amber-400"/><span className="text-xs text-muted-foreground">{preview.rating}</span></div></div>
          </div>
          <p className="text-sm leading-relaxed text-foreground mb-3">{preview.summary}</p>
          <div className="flex flex-col gap-1.5">
            {preview.tradeoffs.map((tf,i)=>(
              <div key={i} className="flex items-center gap-2">
                <span className={cn("size-2 shrink-0 rounded-full",tf.rating==="good"&&"bg-emerald-500",tf.rating==="neutral"&&"bg-amber-400",tf.rating==="bad"&&"bg-red-400")}/>
                <span className="text-xs text-muted-foreground">{tf.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ── Book cover image with emoji fallback ──────────────────────────────────────
function BookCover({book,size}:{book:BookOption;size:"sm"|"lg"}) {
  const [err,setErr] = useState(false);
  const dim = size==="sm"?"size-10 rounded":"size-16 rounded-md";
  if (!err && book.coverImg) {
    return <img src={book.coverImg} alt={book.title} onError={()=>setErr(true)} className={cn(dim,"object-cover shrink-0 bg-muted")} loading="lazy"/>;
  }
  return <div className={cn(dim,"flex shrink-0 items-center justify-center bg-fuego-50 text-2xl")}>{book.cover}</div>;
}

// ── Confirm card ──────────────────────────────────────────────────────────────
function ConfirmCard({book}:{book:BookOption}) {
  const tips = [
    `At 20 pages/day you'll finish "${book.title}" in ${Math.ceil(book.pages/20)} days — block a daily reading slot.`,
    "Write one insight per chapter — reflection multiplies the impact.",
    "Tell one person your reading goal to stay accountable.",
    "When done, pick one idea and apply it within 48 hours.",
  ];
  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl border border-fuego-200 bg-fuego-50/50 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-fuego-100 px-4 py-3">
        <CheckCircle2 className="size-4 shrink-0 text-fuego-500"/>
        <div><p className="text-sm font-semibold">Decided — let's go!</p><p className="text-xs text-muted-foreground">{book.cover} {book.title} · {book.author}</p></div>
      </div>
      <div className="px-4 py-3">
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Make it stick</p>
        <ol className="flex flex-col gap-2.5">
          {tips.map((tip,i)=>(
            <motion.li key={i} initial={{opacity:0,x:-6}} animate={{opacity:1,x:0}} transition={{delay:i*0.1,duration:0.2}} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-fuego-100 text-[10px] font-bold text-fuego-700">{i+1}</span>
              <span className="text-sm leading-relaxed">{tip}</span>
            </motion.li>
          ))}
        </ol>
      </div>
    </div>
  );
}
