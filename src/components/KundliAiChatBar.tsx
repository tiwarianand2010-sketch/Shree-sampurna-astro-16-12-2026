import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Coins,
  CreditCard,
  Loader2,
  MessageCircleQuestion,
  PlayCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { BirthDetails, ChartData, Planet } from '../astro/models';
import { DashaPeriod, currentDashaTriplet } from '../astro/dasha';
import { TransitInfo } from '../astro/transit';
import { Lang, S, signLordOf } from '../astro/strings';
import { tr, trKey } from '../astro/i18n_ui';
import { buildCompactKundliContext } from '../astro/vedic_systems_extra';
import { generatePhaladeshReport } from '../astro/phaladesh_engine';
import { AiQuestionMode, getQuestionCreditCost } from '../services/aiCreditService';
import { callGeminiChatFromBrowser } from '../services/geminiBrowserFallback';

export interface KundliChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

interface KundliAiConversationProps {
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  messages: KundliChatMessage[];
  onSendQuestion: (question: string) => Promise<void>;
  isLoading: boolean;
  onRetryLast?: () => void;
  compactHeader?: boolean;
  credits: number;
  questionMode: AiQuestionMode;
  onChangeMode: (mode: AiQuestionMode) => void;
  onWatchAd: () => void;
  onOpenRecharge?: () => void;
  isAdLoading?: boolean;
  insufficientCreditsForMode: AiQuestionMode | null;
  onDismissInsufficientNotice?: () => void;
}

export const KundliAiConversation: React.FC<KundliAiConversationProps> = ({
  chart,
  details,
  dashaList,
  lang,
  messages,
  onSendQuestion,
  isLoading,
  onRetryLast,
  compactHeader = false,
  credits,
  questionMode,
  onChangeMode,
  onWatchAd,
  onOpenRecharge,
  isAdLoading = false,
  insufficientCreditsForMode,
  onDismissInsufficientNotice,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const active = currentDashaTriplet(dashaList, new Date());
  const requiredCost = getQuestionCreditCost(questionMode);
  const isInsufficientNow = Boolean(insufficientCreditsForMode) || credits < requiredCost;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const suggestions = [
    tr(lang, 'मेरा करियर और पदोन्नति का समय कैसा रहेगा?', 'How are my career and promotion prospects?'),
    tr(lang, 'मेरी वर्तमान महादशा का फल और उपाय बताएं', 'Explain my active Mahadasha & remedies'),
    tr(lang, 'विवाह और पारिवारिक जीवन के बारे में बताएं', 'What does my chart show for marriage & family?'),
    tr(lang, 'धन, स्वास्थ्य, शिक्षा और शुभ रत्न के बारे में बताएं', 'Share insights on wealth, health, education & gemstone'),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (!q || isLoading) return;
    if (credits >= requiredCost) {
      setDraft('');
    }
    await onSendQuestion(q);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Grounded Kundli Snapshot + Credit Balance & Watch Ad Header */}
      <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-xl px-3 py-2 text-[11px] text-[#5C4B3B] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0">
          <span>
            <strong className="text-[#6E1414]">{details.name}</strong> ·{' '}
            {S.sign(chart.lagnaSign, lang)} {S.t('asc_short', lang)} ·{' '}
            {S.sign(chart.planets[Planet.moon].sign, lang)} {S.t('moon_short', lang)}
          </span>
          <span className="text-[#8B1E1E] font-semibold">
            {tr(lang, 'दशा:', 'Dasha:')} {S.planet(active.maha.lord, lang)}
            {active.antar ? ` / ${S.planet(active.antar.lord, lang)}` : ''}
          </span>
        </div>

        {!compactHeader && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF8EB] border border-[#D4AF37] text-[#6E1414] font-bold text-[10.5px]">
              <Coins className="w-3 h-3 text-[#B8860B] shrink-0" />
              <span>
                {tr(lang, 'क्रेडिट:', 'Credits:')} {credits}
              </span>
            </span>
            <button
              type="button"
              onClick={onWatchAd}
              disabled={isAdLoading}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white border border-[#D4AF37]/70 text-[10.5px] font-bold shadow-2xs cursor-pointer disabled:opacity-60"
            >
              {isAdLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-[#F5D076]" />
              ) : (
                <PlayCircle className="w-3 h-3 text-[#F5D076]" />
              )}
              <span>{tr(lang, '+ विज्ञापन देखें (+1)', '+ Watch Ad (+1)')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Always-visible 2-Free-Credits & Watch Ad / Recharge Policy Instruction */}
      <div className="mt-2 bg-[#FFF8EB] border border-[#D4AF37]/70 rounded-xl px-2.5 py-2 text-[10.5px] sm:text-[11px] text-[#4A2511] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          <Coins className="w-3.5 h-3.5 text-[#B8860B] shrink-0 mt-0.5" />
          <span className="leading-snug">
            <strong className="text-[#6E1414]">
              {tr(
                lang,
                `शेष फ्री क्रेडिट: ${credits} • केवल 2 क्रेडिट (2 सामान्य प्रश्न) मुफ़्त हैं।`,
                `Free Credits Left: ${credits} • Only 2 credits (2 quick questions) are free daily.`
              )}
            </strong>{' '}
            {tr(
              lang,
              'अतिरिक्त प्रश्नों के लिए या तो क्रेडिट रिचार्ज (पैसे जमा) करें या वीडियो विज्ञापन देखकर (+1 क्रेडिट) मुफ़्त कमाएँ।',
              'For more questions, either recharge credits or watch a short video ad (+1 free credit).'
            )}
          </span>
        </div>
        {onOpenRecharge && (
          <button
            type="button"
            onClick={onOpenRecharge}
            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-[#FAF6EE] border border-[#D4AF37] text-[#6E1414] font-bold text-[10px] cursor-pointer"
          >
            <CreditCard className="w-3 h-3 text-[#8B1E1E]" />
            <span>{tr(lang, 'क्रेडिट रिचार्ज', 'Recharge')}</span>
          </button>
        )}
      </div>

      {/* Chat Messages Scroll Area */}
      <div className="flex-1 min-h-[140px] overflow-y-auto py-2.5 space-y-2.5 pr-0.5">
        {messages.length === 0 && (
          <div className="space-y-2.5">
            <div className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-xl p-3 text-xs text-[#3B1818] leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-[#6E1414] mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{tr(lang, 'श्री सम्पूर्ण कुंडली एआई (Vedic Advisor)', 'Shri Sampurna Kundli AI')}</span>
              </div>
              {tr(
                lang,
                'आपकी वास्तविक जन्म कुंडली (लग्न, ग्रह स्थिति, महादशा व योग) के आधार पर कोई भी प्रश्न पूछें (नीचे दिए गए उदाहरण पर टैप करें या अपना प्रश्न लिखें):',
                'Ask any question grounded in your Lagna, planetary positions, and active Dasha (tap an example below or type your question):'
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {suggestions.map((sq, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void onSendQuestion(sq)}
                  className="text-left bg-white hover:bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-xl px-3 py-2 text-[11px] font-medium text-[#6E1414] transition-colors shadow-2xs cursor-pointer"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line shadow-2xs ${
                msg.role === 'user'
                  ? 'bg-[#8B1E1E] text-white rounded-br-sm'
                  : msg.isError
                  ? 'bg-rose-50 text-rose-900 border border-rose-300 rounded-bl-sm'
                  : 'bg-[#FAF6EE] text-[#2D241E] border border-[#D4AF37]/60 rounded-bl-sm'
              }`}
            >
              {msg.isError && (
                <div className="flex items-center gap-1.5 font-bold text-rose-700 mb-1 text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr(lang, 'त्रुटि', 'Error')}</span>
                </div>
              )}
              <div>{msg.text}</div>
              {msg.isError && onRetryLast && (
                <button
                  type="button"
                  onClick={onRetryLast}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#8B1E1E] underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr(lang, 'पुनः प्रयास करें', 'Retry')}</span>
                </button>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-[#6E1414] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8B1E1E]" />
              <span>{tr(lang, 'कुंडली विश्लेषण तैयार हो रहा है...', 'Analyzing your Kundli...')}</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Friendly Insufficient Credits Prompt */}
      {isInsufficientNow && (
        <div className="mb-2 rounded-xl bg-amber-50 border border-amber-400/80 px-3 py-2 text-[11px] text-[#4A2511] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Coins className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="leading-snug">
              {credits === 1 && questionMode === 'detailed'
                ? tr(
                    lang,
                    'विस्तृत विश्लेषण के लिए 2 क्रेडिट चाहिए (आपके पास 1 फ्री क्रेडिट शेष है)। +1 क्रेडिट के लिए वीडियो देखें, रिचार्ज करें या सामान्य प्रश्न (1 क्रेडिट) चुनें।',
                    'Detailed Analysis needs 2 credits (1 left). Watch a video (+1), recharge credits, or switch to Quick Question (1 credit).'
                  )
                : tr(
                    lang,
                    'आपके मुफ़्त 2 क्रेडिट समाप्त हो गए हैं (0 शेष)। आगे पूछने के लिए वीडियो विज्ञापन देखें (+1 क्रेडिट) या क्रेडिट रिचार्ज (पैसे जमा) करें।',
                    'Your 2 free daily credits are used up (0 left). Watch a video ad (+1 credit) or recharge credits to continue.'
                  )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {credits >= 1 && questionMode === 'detailed' && (
              <button
                type="button"
                onClick={() => {
                  onChangeMode('quick');
                  onDismissInsufficientNotice?.();
                }}
                className="px-2 py-1 rounded-lg bg-white border border-amber-500 text-[#6E1414] font-bold text-[10.5px] cursor-pointer"
              >
                {tr(lang, 'सामान्य प्रश्न (1)', 'Quick (1 Credit)')}
              </button>
            )}
            <button
              type="button"
              onClick={onWatchAd}
              disabled={isAdLoading}
              className="px-2.5 py-1 rounded-lg bg-[#8B1E1E] hover:bg-[#6E1414] text-white font-bold text-[10.5px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <PlayCircle className="w-3 h-3 text-[#F5D076]" />
              <span>{tr(lang, '+ वीडियो देखें (+1)', '+ Watch Ad (+1)')}</span>
            </button>
            {onOpenRecharge && (
              <button
                type="button"
                onClick={onOpenRecharge}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FAF6EE] border border-[#D4AF37] text-[#6E1414] font-bold text-[10.5px] inline-flex items-center gap-1 cursor-pointer"
              >
                <CreditCard className="w-3 h-3 text-[#8B1E1E]" />
                <span>{tr(lang, 'पैसे जमा / रिचार्ज', 'Recharge')}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2-Tier Question Mode Selector */}
      <div className="pt-2 border-t border-[#D4AF37]/40 space-y-2 shrink-0">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onChangeMode('quick');
              onDismissInsufficientNotice?.();
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
              questionMode === 'quick'
                ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-2xs'
                : 'bg-[#FAF6EE] text-[#5C4B3B] border-[#D4AF37]/60 hover:bg-[#F3E9D2]'
            }`}
          >
            <div className="text-[10.5px] sm:text-[11px] font-bold leading-tight truncate">
              {tr(lang, 'सामान्य प्रश्न (1 क्रेडिट)', 'Quick Question (1 Credit)')}
            </div>
            <div
              className={`text-[9.5px] leading-tight truncate ${
                questionMode === 'quick' ? 'text-[#F5D076]' : 'text-[#8C7A6B]'
              }`}
            >
              {tr(lang, 'संक्षिप्त उत्तर (~150 शब्द)', 'Concise answer (~150 words)')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeMode('detailed');
              onDismissInsufficientNotice?.();
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
              questionMode === 'detailed'
                ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-2xs'
                : 'bg-[#FAF6EE] text-[#5C4B3B] border-[#D4AF37]/60 hover:bg-[#F3E9D2]'
            }`}
          >
            <div className="text-[10.5px] sm:text-[11px] font-bold leading-tight truncate">
              {tr(lang, 'विस्तृत विश्लेषण (2 क्रेडिट)', 'Detailed Analysis (2 Credits)')}
            </div>
            <div
              className={`text-[9.5px] leading-tight truncate ${
                questionMode === 'detailed' ? 'text-[#F5D076]' : 'text-[#8C7A6B]'
              }`}
            >
              {tr(lang, 'दशा, समय, दिशा व उपाय (~350 शब्द)', 'Timing, houses, Dasha & remedies')}
            </div>
          </button>
        </div>

        {/* Chat Input Form */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            data-no-focus-scroll="true"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={tr(lang, 'अपना प्रश्न लिखें (जैसे: करियर, विवाह, धन)...', 'Type your Kundli question...')}
            className="flex-1 min-w-0 h-10 bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl px-3 text-[16px] sm:text-sm text-[#3B1818] placeholder:text-gray-400 focus:outline-none focus:border-[#8B1E1E]"
          />
          <button
            type="submit"
            disabled={isLoading || !draft.trim()}
            aria-label={tr(lang, 'भेजें', 'Send')}
            className="h-10 px-3.5 rounded-xl bg-[linear-gradient(135deg,#8B1E1E,#631010)] disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#F5D076]" />
            <span className="hidden sm:inline">{tr(lang, 'पूछें', 'Ask')}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

interface KundliAiStickyBarProps {
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  messages: KundliChatMessage[];
  onSendQuestion: (question: string) => Promise<void>;
  isLoading: boolean;
  onRetryLast: () => void;
  isDrawerOpen: boolean;
  onSetDrawerOpen: (open: boolean) => void;
  credits: number;
  questionMode: AiQuestionMode;
  onChangeMode: (mode: AiQuestionMode) => void;
  onWatchAd: () => void;
  onOpenRecharge?: () => void;
  isAdLoading?: boolean;
  insufficientCreditsForMode: AiQuestionMode | null;
  onDismissInsufficientNotice?: () => void;
}

export const KundliAiStickyBar: React.FC<KundliAiStickyBarProps> = ({
  chart,
  details,
  dashaList,
  transits,
  lang,
  messages,
  onSendQuestion,
  isLoading,
  onRetryLast,
  isDrawerOpen,
  onSetDrawerOpen,
  credits,
  questionMode,
  onChangeMode,
  onWatchAd,
  onOpenRecharge,
  isAdLoading = false,
  insufficientCreditsForMode,
  onDismissInsufficientNotice,
}) => {
  const [barInput, setBarInput] = useState('');

  const handleBarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = barInput.trim();
    onSetDrawerOpen(true);
    if (!q) return;
    if (credits >= getQuestionCreditCost(questionMode)) {
      setBarInput('');
    }
    await onSendQuestion(q);
  };

  return (
    <>
      <div
        data-no-focus-scroll="true"
        className="no-print fixed bottom-0 left-0 right-0 z-30 safe-pb bg-[#FFFDF9]/98 backdrop-blur-md border-t-[1.5px] border-[#D4AF37] shadow-[0_-4px_18px_rgba(110,20,20,0.08)]"
      >
        {/* Slim Always-Visible Free Credit & Policy Strip (Mobile + Desktop) */}
        <div className="bg-[#FAF6EE] border-b border-[#D4AF37]/40 px-2.5 sm:px-5 py-1">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
            <button
              type="button"
              onClick={() => onSetDrawerOpen(true)}
              className="inline-flex items-center gap-1 min-w-0 text-left text-[#6E1414] font-semibold truncate cursor-pointer"
            >
              <Coins className="w-3 h-3 text-[#B8860B] shrink-0" />
              <span className="font-bold shrink-0">
                {tr(lang, `फ्री क्रेडिट: ${credits}`, `Free Credits: ${credits}`)}
              </span>
              <span className="text-[#5C4B3B] truncate">
                {tr(
                  lang,
                  '· केवल 2 प्रश्न मुफ़्त (बाकी हेतु रिचार्ज या वीडियो देखें)',
                  '· Only 2 free (watch ad or recharge for more)'
                )}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onWatchAd}
                disabled={isAdLoading}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#8B1E1E] text-white font-bold text-[9.5px] sm:text-[10px] cursor-pointer disabled:opacity-60"
              >
                <PlayCircle className="w-2.5 h-2.5 text-[#F5D076]" />
                <span>{tr(lang, '+वीडियो (+1)', '+Ad (+1)')}</span>
              </button>
              {onOpenRecharge && (
                <button
                  type="button"
                  onClick={onOpenRecharge}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white border border-[#D4AF37] text-[#6E1414] font-bold text-[9.5px] sm:text-[10px] cursor-pointer"
                >
                  <span>{tr(lang, 'रिचार्ज', 'Recharge')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleBarSubmit}
          className="max-w-7xl mx-auto safe-px sm:px-5 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            onClick={() => onSetDrawerOpen(true)}
            aria-label={tr(lang, 'कुंडली एआई चैट खोलें', 'Open Kundli AI Chat')}
            className="w-9 h-9 rounded-full bg-[linear-gradient(135deg,#8B1E1E,#631010)] flex items-center justify-center shrink-0 shadow-xs border border-[#D4AF37]/60 cursor-pointer"
          >
            <MessageCircleQuestion className="w-4 h-4 text-[#F5D076]" />
          </button>

          <input
            type="text"
            data-no-focus-scroll="true"
            value={barInput}
            onChange={(e) => setBarInput(e.target.value)}
            placeholder={tr(lang, 'कुंडली एआई से चैट करें...', 'Chat with Kundli AI...')}
            className="flex-1 min-w-0 h-10 bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-full px-3.5 text-[16px] sm:text-sm text-[#3B1818] placeholder:text-[#6B5B4E] focus:outline-none focus:border-[#8B1E1E]"
          />

          <button
            type="submit"
            disabled={isLoading}
            aria-label={tr(lang, 'भेजें', 'Send')}
            className="h-9 px-3 sm:px-3.5 rounded-full bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5D076]" />
            ) : (
              <Send className="w-3.5 h-3.5 text-[#F5D076]" />
            )}
            <span>{tr(lang, 'भेजें', 'Send')}</span>
          </button>
        </form>
      </div>

      {isDrawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="no-print fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full sm:max-w-xl h-[86dvh] sm:h-[640px] bg-[#FFFDF9] border-t-2 sm:border-2 border-[#D4AF37] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden safe-pb">
              <div className="bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#F5D076] shrink-0" />
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-[#F5D076] truncate">
                      {tr(lang, 'कुंडली एआई परामर्श (Kundli AI)', 'Kundli AI Consultation')}
                    </h4>
                    <p className="text-[10px] text-white/85 truncate">
                      {tr(
                        lang,
                        `${details.name} की कुंडली पर आधारित`,
                        `Based on ${details.name}'s Kundli`
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 border border-[#F5D076]/50 text-[#F5D076] font-bold text-[10.5px]">
                    <Coins className="w-3 h-3 shrink-0" />
                    <span>
                      {tr(lang, 'क्रेडिट:', 'Credits:')} {credits}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={onWatchAd}
                    disabled={isAdLoading}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#D4AF37] hover:bg-[#F5D076] text-[#4A0D0D] text-[10.5px] font-bold shadow-2xs cursor-pointer disabled:opacity-60"
                  >
                    {isAdLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <PlayCircle className="w-3 h-3" />
                    )}
                    <span>{tr(lang, '+ वीडियो (+1)', '+ Watch Ad (+1)')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetDrawerOpen(false)}
                    aria-label={trKey(lang, 'close')}
                    className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 p-3 sm:p-4">
                <KundliAiConversation
                  chart={chart}
                  details={details}
                  dashaList={dashaList}
                  transits={transits}
                  lang={lang}
                  messages={messages}
                  onSendQuestion={onSendQuestion}
                  isLoading={isLoading}
                  onRetryLast={onRetryLast}
                  compactHeader
                  credits={credits}
                  questionMode={questionMode}
                  onChangeMode={onChangeMode}
                  onWatchAd={onWatchAd}
                  onOpenRecharge={onOpenRecharge}
                  isAdLoading={isAdLoading}
                  insufficientCreditsForMode={insufficientCreditsForMode}
                  onDismissInsufficientNotice={onDismissInsufficientNotice}
                />
              </div>
            </div>
          </div>,
          document.getElementById('ssa-app-shell') || document.body
        )}
    </>
  );
};

function sanitizeAiErrorMessage(raw: string | undefined, status: number, lang: Lang): string {
  const busyMsg = tr(
    lang,
    'सर्वर अभी व्यस्त है, कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
    'Server is currently busy, please try again in a few seconds.'
  );
  const genericMsg = tr(
    lang,
    'कुंडली एआई से उत्तर प्राप्त करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।',
    'Unable to get a response right now. Please try again.'
  );

  const trimmed = (raw || '').trim();
  const lower = trimmed.toLowerCase();

  if (
    status === 503 ||
    status === 429 ||
    status === 502 ||
    status === 504 ||
    lower.includes('503') ||
    lower.includes('429') ||
    lower.includes('unavailable') ||
    lower.includes('resource_exhausted') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return busyMsg;
  }

  if (!trimmed || trimmed.startsWith('{') || trimmed.startsWith('[') || lower.includes('"error"')) {
    return genericMsg;
  }

  return trimmed;
}

export function buildFreeLocalKundliAnswer(params: {
  question: string;
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  mode?: AiQuestionMode;
}): string {
  const { question, chart, details, dashaList, transits, lang, mode = 'quick' } = params;
  const active = currentDashaTriplet(dashaList, new Date());
  const lagna = S.sign(chart.lagnaSign, lang);
  const moonSign = S.sign(chart.planets[Planet.moon].sign, lang);
  const nak = S.nakshatra(chart.planets[Planet.moon].nakshatra, lang);
  const pada = chart.planets[Planet.moon].pada;
  const maha = S.planet(active.maha.lord, lang);
  const antar = active.antar ? S.planet(active.antar.lord, lang) : '';
  const prat = active.pratyantar ? S.planet(active.pratyantar.lord, lang) : '';

  const houseOf = (p: Planet) => (((chart.planets[p].sign - chart.lagnaSign) % 12 + 12) % 12) + 1;
  const lordSign = (h: number) => (((chart.lagnaSign - 1 + (h - 1)) % 12) + 1);
  const h1Lord = S.planet(signLordOf(lordSign(1)), lang);
  const h7Lord = S.planet(signLordOf(lordSign(7)), lang);
  const h10Lord = S.planet(signLordOf(lordSign(10)), lang);
  const h2Lord = S.planet(signLordOf(lordSign(2)), lang);
  const h5Lord = S.planet(signLordOf(lordSign(5)), lang);

  const sunHouse = houseOf(Planet.sun);
  const jupHouse = houseOf(Planet.jupiter);
  const venHouse = houseOf(Planet.venus);
  const satHouse = houseOf(Planet.saturn);
  const marsHouse = houseOf(Planet.mars);
  const mercHouse = houseOf(Planet.mercury);
  const rahuHouse = houseOf(Planet.rahu);

  const phaladesh = generatePhaladeshReport(chart, dashaList, new Date(), details);
  const gems = phaladesh.gemstones.recommended;
  const primaryGem = gems[0];
  const gemText = primaryGem
    ? `${tr(lang, primaryGem.gemHi, primaryGem.gemEn)} (${S.planet(primaryGem.planet, lang)})`
    : h1Lord;

  const q = question.toLowerCase();
  const isCareer = /career|job|work|promo|business|gov|करियर|नौकरी|व्यापार|पदोन्नति|ব্যবসা|চাকরি|करिअर|નોકરી|வேலை|ఉద్యోగం|ജോലി|ಕೆಲಸ|事业|工作/.test(q);
  const isMarriage = /marr|love|wife|husband|partner|spouse|family|विवाह|शादी|प्रेम|जीवनसाथी|परिवार|বিবাহ|लग्न|திருமணம்|వివాహం|വിവാഹം|ಮದುವೆ|婚姻|感情/.test(q);
  const isWealth = /wealth|money|rich|finance|invest|property|house|land|धन|पैसे|निवेश|संपत्ति|अर्थ|অর্থ|संपत्ती|પૈસા|பணம்|ధనం|സമ്പത്ത്|ಹಣ|财富|财运/.test(q);
  const isHealth = /health|disease|ill|sick|body|pain|स्वास्थ्य|रोग|बीमारी|तबीयत|স্বাস্থ্য|आरोग्य|આરોગ્ય|ஆரோக்கியம்|ఆరోగ్యం|ആരോഗ്യം|ಆರೋಗ್ಯ|健康/.test(q);
  const isEdu = /edu|study|exam|child|baby|son|daughter|विद्या|शिक्षा|पढ़ाई|संतान|পড়াশোনা|शिक्षण|અભ્યાસ|கல்வி|విద్య|വിദ്യാഭ്യാസം|ಶಿಕ್ಷಣ|学业|子女/.test(q);
  const isTravel = /foreign|abroad|visa|travel|reloc|विदेश|यात्रा|প্রবাস|परदेश|વિદેશ|வெளிநாடு|విదేశ|വിദേശ|ವಿದೇಶ|出国|旅行/.test(q);
  const isRemedy = /gem|stone|remedy|upay|puja|mantra|रत्न|उपाय|मंत्र|पूजा|प्रतीकार|உபாயம்|పరిహారం|പരിഹാരം|ಪರಿಹಾರ|宝石|开运/.test(q);

  if (lang === 'hi') {
    let guidance = `आपकी कुंडली में लग्नेश ${h1Lord} (${houseOf(signLordOf(lordSign(1)))}वें भाव), ${moonSign} चंद्र राशि तथा ${nak} नक्षत्र (चरण ${pada}) हैं।`;
    if (isCareer) {
      guidance = `दशमेश ${h10Lord} (${houseOf(signLordOf(lordSign(10)))}वें भाव), सूर्य (${sunHouse}वें भाव) व शनि (${satHouse}वें भाव) कार्यक्षेत्र की दिशा तय कर रहे हैं। ${maha}/${antar || maha} दशा में पदोन्नति और नई जिम्मेदारी के अवसर बनते हैं।`;
    } else if (isMarriage) {
      guidance = `सप्तमेश ${h7Lord} (${houseOf(signLordOf(lordSign(7)))}वें भाव), शुक्र (${venHouse}वें भाव) और गुरु (${jupHouse}वें भाव) वैवाहिक व पारिवारिक सुख के प्रमुख कारक हैं। ${maha} महादशा में संवाद और सामंजस्य लाभकारी रहेगा।`;
    } else if (isWealth) {
      guidance = `धनेश ${h2Lord}, गुरु (${jupHouse}वें भाव) एवं शुक्र (${venHouse}वें भाव) धन संचय व संपत्ति योग बना रहे हैं। दीर्घकालिक और अनुशासित निवेश अधिक स्थिर फल देगा।`;
    } else if (isHealth) {
      guidance = `लग्नेश ${h1Lord} और मंगल (${marsHouse}वें भाव) शारीरिक ऊर्जा दर्शाते हैं। दिनचर्या, प्राणायाम और सूर्य नमस्कार से रोग-प्रतिरोधक क्षमता मजबूत रहेगी।`;
    } else if (isEdu) {
      guidance = `पंचमेश ${h5Lord}, बुध (${mercHouse}वें भाव) और गुरु (${jupHouse}वें भाव) विद्या, बुद्धि व संतान सुख के कारक हैं। नियमित एकाग्रता से प्रतियोगी कार्यों में सफलता मिलेगी।`;
    } else if (isTravel) {
      guidance = `नवम-द्वादश भाव और राहु (${rahuHouse}वें भाव) दूरस्थ स्थान या विदेश संपर्क से जुड़े संकेत दे रहे हैं; ${maha}${antar ? `/${antar}` : ''} दशा यात्रा में सहायक है।`;
    } else if (isRemedy) {
      guidance = `लग्नेश ${h1Lord} के अनुसार जीवन रत्न ${gemText} (शुभ मुहूर्त व रत्न विधि जांचकर) तथा इष्ट देव की नियमित उपासना सर्वोत्तम रहेगी।`;
    }

    const transitNote = transits.sadeSati
      ? 'गोचर शनि साढ़े साती सक्रिय है — शनिवार को तिल के तेल का दीपक जलाएं एवं हनुमान चालीसा का पाठ करें।'
      : transits.dhaiya
      ? 'गोचर शनि ढैय्या सक्रिय है — कार्य में धैर्य और शनिवार को दान लाभकारी है।'
      : `गोचर शनि चंद्र से ${transits.saturnFromMoon}वें भाव में होने से समग्र गोचर संतुलित है।`;

    const extraDetail =
      mode === 'detailed'
        ? `\n• अनुकूल समय व दिशा: ${maha}${antar ? ` / ${antar}` : ''} अवधि में धैर्यपूर्ण निर्णय लाभ देंगे; गुरु (${jupHouse}वें भाव) के प्रभाव से पूर्व/उत्तर दिशा शुभ रहेगी।\n• सावधानी व योग: कुंडली में प्रमुख योगों के अनुसार बड़े आर्थिक या व्यावसायिक निर्णय गुरुवार या शुभ मुहूर्त में लें।`
        : '';

    return `${details.name} जी (ऑफ़लाइन वैदिक विश्लेषण):\n\n• जन्म कुंडली: ${lagna} लग्न, ${moonSign} चंद्र राशि (${nak}, चरण ${pada})।\n• सक्रिय दशा: ${maha} महादशा${antar ? ` → ${antar} अंतर्दशा` : ''}${prat ? ` → ${prat} प्रत्यंतर्दशा` : ''}।\n• मुख्य फल: ${guidance}${extraDetail}\n• गोचर व उपाय: ${transitNote} शुभ रत्न संदर्भ: ${gemText}।`;
  }

  const labelHeader = tr(lang, 'ऑफ़लाइन वैदिक विश्लेषण', 'Offline Vedic Analysis');
  const labelCore = S.t('birth_details', lang);
  const labelDasha = `${S.t('mahadasha', lang)} / ${S.t('antardasha', lang)}`;
  const labelFocus = tr(lang, 'मुख्य फल', 'Key Insight');
  const labelRemedy = tr(lang, 'गोचर व उपाय', 'Transit & Remedy');
  const dashaPair = `${maha}${antar ? ` / ${antar}` : ''}`;

  const msg: Record<
    Exclude<Lang, 'hi'>,
    {
      overview: string;
      career: string;
      marriage: string;
      wealth: string;
      health: string;
      edu: string;
      travel: string;
      remedy: string;
    }
  > = {
    en: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `10th Lord ${h10Lord}, ${S.planet(Planet.sun, lang)} (H${sunHouse}), and ${S.planet(Planet.saturn, lang)} (H${satHouse}) shape career growth during ${dashaPair}.`,
      marriage: `7th Lord ${h7Lord}, ${S.planet(Planet.venus, lang)} (H${venHouse}), and ${S.planet(Planet.jupiter, lang)} (H${jupHouse}) govern marriage & partnership harmony.`,
      wealth: `2nd Lord ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (H${jupHouse}), and ${S.planet(Planet.venus, lang)} (H${venHouse}) indicate steady wealth building with disciplined planning.`,
      health: `Ascendant Lord ${h1Lord} and ${S.planet(Planet.mars, lang)} (H${marsHouse}) highlight vitality; regular sleep and morning pranayama support recovery.`,
      edu: `5th Lord ${h5Lord}, ${S.planet(Planet.mercury, lang)} (H${mercHouse}), and ${S.planet(Planet.jupiter, lang)} (H${jupHouse}) favor focused learning & progeny well-being.`,
      travel: `${S.planet(Planet.rahu, lang)} (H${rahuHouse}) and ${dashaPair} Dasha point toward distant travel and cross-border opportunities.`,
      remedy: `Primary life gemstone: ${gemText}. Regular morning Sun offering and ${h1Lord} mantra recitation strengthen chart balance.`,
    },
    bn: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada})।`,
      career: `দশমেশ ${h10Lord}, ${S.planet(Planet.sun, lang)} (ভাব ${sunHouse}) এবং ${S.planet(Planet.saturn, lang)} (ভাব ${satHouse}) — ${dashaPair} দশায় কর্ম ও পদোন্নতিতে সহায়ক।`,
      marriage: `সপ্তমেশ ${h7Lord}, ${S.planet(Planet.venus, lang)} (ভাব ${venHouse}) এবং ${S.planet(Planet.jupiter, lang)} (ভাব ${jupHouse}) বিবাহ ও দাম্পত্য সামঞ্জস্য নির্দেশ করে।`,
      wealth: `দ্বিতীয়পতি ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (ভাব ${jupHouse}) এবং ${S.planet(Planet.venus, lang)} (ভাব ${venHouse}) পরিকল্পিত সঞ্চয় ও ধনবৃদ্ধির যোগ দেখায়।`,
      health: `লগ্নেশ ${h1Lord} ও ${S.planet(Planet.mars, lang)} (ভাব ${marsHouse}) প্রাণশক্তি নির্দেশ করে; নিয়মিত ঘুম ও প্রাতঃকালীন প্রাণায়াম উপকারী।`,
      edu: `পঞ্চমেশ ${h5Lord}, ${S.planet(Planet.mercury, lang)} (ভাব ${mercHouse}) ও ${S.planet(Planet.jupiter, lang)} (ভাব ${jupHouse}) শিক্ষা, প্রজ্ঞা ও সন্তানের জন্য শুভ।`,
      travel: `${S.planet(Planet.rahu, lang)} (ভাব ${rahuHouse}) এবং ${dashaPair} দশা দূরযাত্রা ও বিদেশ সংক্রান্ত সুযোগ নির্দেশ করে।`,
      remedy: `লগ্নেশ ${h1Lord} অনুযায়ী জীবন রত্ন: ${gemText}। সূর্য অর্ঘ্য ও ${h1Lord} মন্ত্র জপ কুণ্ডলীর ভারসাম্য বাড়ায়।`,
    },
    mr: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `दशमेश ${h10Lord}, ${S.planet(Planet.sun, lang)} (भाव ${sunHouse}) व ${S.planet(Planet.saturn, lang)} (भाव ${satHouse}) हे ${dashaPair} दशेत करिअर वाढीस पोषक आहेत.`,
      marriage: `सप्तमेश ${h7Lord}, ${S.planet(Planet.venus, lang)} (भाव ${venHouse}) व ${S.planet(Planet.jupiter, lang)} (भाव ${jupHouse}) वैवाहिक सौख्य व भागीदारी दर्शवतात.`,
      wealth: `द्वितीयेश ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (भाव ${jupHouse}) व ${S.planet(Planet.venus, lang)} (भाव ${venHouse}) शिस्तबद्ध गुंतवणुकीतून धनवृद्धी दर्शवतात.`,
      health: `लग्नेश ${h1Lord} व ${S.planet(Planet.mars, lang)} (भाव ${marsHouse}) आरोग्य व ऊर्जा दर्शवतात; नियमित झोप व प्राणायाम फायदेशीर ठरतात.`,
      edu: `पंचमेश ${h5Lord}, ${S.planet(Planet.mercury, lang)} (भाव ${mercHouse}) व ${S.planet(Planet.jupiter, lang)} (भाव ${jupHouse}) शिक्षण व संतती कल्याणास अनुकूल आहेत.`,
      travel: `${S.planet(Planet.rahu, lang)} (भाव ${rahuHouse}) व ${dashaPair} दशा दूरचा प्रवास व परदेश संधी दर्शवतात.`,
      remedy: `लग्नेश ${h1Lord} नुसार प्रमुख रत्न: ${gemText}. नियमित सूर्यार्घ्य व ${h1Lord} मंत्र जप कुंडलीचे बळ वाढवतात.`,
    },
    gu: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `દશમેશ ${h10Lord}, ${S.planet(Planet.sun, lang)} (ભાવ ${sunHouse}) અને ${S.planet(Planet.saturn, lang)} (ભાવ ${satHouse}) — ${dashaPair} દશામાં કારકિર્દી વિકાસ સૂચવે છે.`,
      marriage: `સપ્તમેશ ${h7Lord}, ${S.planet(Planet.venus, lang)} (ભાવ ${venHouse}) અને ${S.planet(Planet.jupiter, lang)} (ભાવ ${jupHouse}) લગ્ન અને દાંપત્ય સુમેળ દર્શાવે છે.`,
      wealth: `દ્વિતીયેશ ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (ભાવ ${jupHouse}) અને ${S.planet(Planet.venus, lang)} (ભાવ ${venHouse}) આયોજનબદ્ધ ધનવૃદ્ધિ સૂચવે છે.`,
      health: `લગ્નેશ ${h1Lord} અને ${S.planet(Planet.mars, lang)} (ભાવ ${marsHouse}) શક્તિ સૂચવે છે; નિયમિત ઊંઘ અને સવારનો પ્રાણાયામ લાભદાયી છે.`,
      edu: `પંચમેશ ${h5Lord}, ${S.planet(Planet.mercury, lang)} (ભાવ ${mercHouse}) અને ${S.planet(Planet.jupiter, lang)} (ભાવ ${jupHouse}) અભ્યાસ અને સંતાન સુખ માટે શુભ છે.`,
      travel: `${S.planet(Planet.rahu, lang)} (ભાવ ${rahuHouse}) અને ${dashaPair} દશા દૂરની યાત્રા અને વિદેશ તકો દર્શાવે છે.`,
      remedy: `લગ્નેશ ${h1Lord} મુજબ જીવન રત્ન: ${gemText}. નિયમિત સૂર્ય અર્ઘ્ય અને ${h1Lord} મંત્ર જાપ કુંડળીને મજબૂત કરે છે.`,
    },
    ta: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `10-ம் அதிபதி ${h10Lord}, ${S.planet(Planet.sun, lang)} (பாவம் ${sunHouse}), ${S.planet(Planet.saturn, lang)} (பாவம் ${satHouse}) ஆகியோர் ${dashaPair} தசையில் தொழில் வளர்ச்சியைத் தருகின்றனர்.`,
      marriage: `7-ம் அதிபதி ${h7Lord}, ${S.planet(Planet.venus, lang)} (பாவம் ${venHouse}), ${S.planet(Planet.jupiter, lang)} (பாவம் ${jupHouse}) திருமண இணக்கத்தைக் குறிக்கின்றனர்.`,
      wealth: `2-ம் அதிபதி ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (பாவம் ${jupHouse}), ${S.planet(Planet.venus, lang)} (பாவம் ${venHouse}) சீரான திட்டமிடல் மூலம் செல்வ வளர்ச்சியைக் காட்டுகின்றனர்.`,
      health: `லக்னாதிபதி ${h1Lord} மற்றும் ${S.planet(Planet.mars, lang)} (பாவம் ${marsHouse}) ஆரோக்கியத்தைக் காட்டுகின்றனர்; நல்ல உறக்கமும் பிராணாயாமமும் நலம் தரும்.`,
      edu: `5-ம் அதிபதி ${h5Lord}, ${S.planet(Planet.mercury, lang)} (பாவம் ${mercHouse}), ${S.planet(Planet.jupiter, lang)} (பாவம் ${jupHouse}) கல்வி மற்றும் சந்ததி நலனுக்குச் சாதகமாக உள்ளனர்.`,
      travel: `${S.planet(Planet.rahu, lang)} (பாவம் ${rahuHouse}) மற்றும் ${dashaPair} தசை தூரப் பயணம், வெளிநாட்டு வாய்ப்புகளைக் குறிக்கின்றன.`,
      remedy: `முதன்மை ரத்தினம்: ${gemText}. காலை சூரிய வழிபாடும் ${h1Lord} மந்திர ஜபமும் ஜாதக பலத்தைக் கூட்டும்.`,
    },
    te: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `10వ అధిపతి ${h10Lord}, ${S.planet(Planet.sun, lang)} (భావం ${sunHouse}), ${S.planet(Planet.saturn, lang)} (భావం ${satHouse}) ${dashaPair} దశలో వృత్తి పురోగతిని సూచిస్తారు.`,
      marriage: `7వ అధిపతి ${h7Lord}, ${S.planet(Planet.venus, lang)} (భావం ${venHouse}), ${S.planet(Planet.jupiter, lang)} (భావం ${jupHouse}) వివాహ మరియు దాంపత్య సామరస్యాన్ని సూచిస్తారు.`,
      wealth: `2వ అధిపతి ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (భావం ${jupHouse}), ${S.planet(Planet.venus, lang)} (భావం ${venHouse}) క్రమశిక్షణతో కూడిన ధన వృద్ధిని సూచిస్తారు.`,
      health: `లగ్నాధిపతి ${h1Lord}, ${S.planet(Planet.mars, lang)} (భావం ${marsHouse}) ఆరోగ్య శక్తిని సూచిస్తారు; నియమిత నిద్ర, ప్రాణాయామం మేలు చేస్తాయి.`,
      edu: `5వ అధిపతి ${h5Lord}, ${S.planet(Planet.mercury, lang)} (భావం ${mercHouse}), ${S.planet(Planet.jupiter, lang)} (భావం ${jupHouse}) విద్య మరియు సంతాన శుభాన్ని ఇస్తారు.`,
      travel: `${S.planet(Planet.rahu, lang)} (భావం ${rahuHouse}) మరియు ${dashaPair} దశ దూర ప్రయాణాలు, విదేశీ అవకాశాలను సూచిస్తాయి.`,
      remedy: `ప్రధాన జీవన రత్నం: ${gemText}. ఉదయ సూర్య అర్ఘ్యం, ${h1Lord} మంత్ర జపం జాతక సమతుల్యతను పెంచుతాయి.`,
    },
    ml: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `പത്താം ഭാവാധിപൻ ${h10Lord}, ${S.planet(Planet.sun, lang)} (ഭാവം ${sunHouse}), ${S.planet(Planet.saturn, lang)} (ഭാവം ${satHouse}) എന്നിവർ ${dashaPair} ദശയിൽ തൊഴിൽ പുരോഗതി നൽകുന്നു.`,
      marriage: `ഏഴാം ഭാവാധിപൻ ${h7Lord}, ${S.planet(Planet.venus, lang)} (ഭാവം ${venHouse}), ${S.planet(Planet.jupiter, lang)} (ഭാവം ${jupHouse}) വിവാഹ യോജിപ്പും ദാമ്പത്യ സൗഖ്യവും കാണിക്കുന്നു.`,
      wealth: `രണ്ടാം ഭാവാധിപൻ ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (ഭാവം ${jupHouse}), ${S.planet(Planet.venus, lang)} (ഭാവം ${venHouse}) ക്രമമായ ധനവളർച്ച സൂചിപ്പിക്കുന്നു.`,
      health: `ലഗ്നാധിപൻ ${h1Lord}, ${S.planet(Planet.mars, lang)} (ഭാവം ${marsHouse}) എന്നിവർ ആരോഗ്യം കാണിക്കുന്നു; കൃത്യമായ ഉറക്കവും പ്രാണായാമവും ഗുണം ചെയ്യും.`,
      edu: `അഞ്ചാം ഭാവാധിപൻ ${h5Lord}, ${S.planet(Planet.mercury, lang)} (ഭാവം ${mercHouse}), ${S.planet(Planet.jupiter, lang)} (ഭാവം ${jupHouse}) വിദ്യാഭ്യാസത്തിനും സന്താന സൗഖ്യത്തിനും ശുഭമാണ്.`,
      travel: `${S.planet(Planet.rahu, lang)} (ഭാവം ${rahuHouse}), ${dashaPair} ദശ എന്നിവ ദൂരയാത്രയും വിദേശ അവസരങ്ങളും സൂചിപ്പിക്കുന്നു.`,
      remedy: `പ്രധാന രത്നം: ${gemText}. രാവിലെ സൂര്യനമസ്കാരവും ${h1Lord} മന്ത്രജപവും ജാതകബലം വർദ്ധിപ്പിക്കും.`,
    },
    kn: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord}), ${S.t('moon_sign', lang)}: ${moonSign}, ${S.t('nakshatra', lang)}: ${nak} (${pada}).`,
      career: `10ನೇ ಅಧಿಪತಿ ${h10Lord}, ${S.planet(Planet.sun, lang)} (ಭಾವ ${sunHouse}), ${S.planet(Planet.saturn, lang)} (ಭಾವ ${satHouse}) ${dashaPair} ದಶೆಯಲ್ಲಿ ವೃತ್ತಿ ಪ್ರಗತಿಯನ್ನು ತೋರಿಸುತ್ತಾರೆ.`,
      marriage: `7ನೇ ಅಧಿಪತಿ ${h7Lord}, ${S.planet(Planet.venus, lang)} (ಭಾವ ${venHouse}), ${S.planet(Planet.jupiter, lang)} (ಭಾವ ${jupHouse}) ವಿವಾಹ ಮತ್ತು ದಾಂಪತ್ಯ ಸಾಮರಸ್ಯವನ್ನು ಸೂಚಿಸುತ್ತಾರೆ.`,
      wealth: `2ನೇ ಅಧಿಪತಿ ${h2Lord}, ${S.planet(Planet.jupiter, lang)} (ಭಾವ ${jupHouse}), ${S.planet(Planet.venus, lang)} (ಭಾವ ${venHouse}) ಶಿಸ್ತುಬದ್ಧ ಯೋಜನೆಯಿಂದ ಧನ ವೃದ್ಧಿಯನ್ನು ಸೂಚಿಸುತ್ತಾರೆ.`,
      health: `ಲಗ್ನಾಧಿಪತಿ ${h1Lord} ಮತ್ತು ${S.planet(Planet.mars, lang)} (ಭಾವ ${marsHouse}) ಆರೋಗ್ಯವನ್ನು ಸೂಚಿಸುತ್ತಾರೆ; ನಿಯಮಿತ ನಿದ್ರೆ ಮತ್ತು ಪ್ರಾಣಾಯಾಮ ಸಹಾಯಕ.`,
      edu: `5ನೇ ಅಧಿಪತಿ ${h5Lord}, ${S.planet(Planet.mercury, lang)} (ಭಾವ ${mercHouse}), ${S.planet(Planet.jupiter, lang)} (ಭಾವ ${jupHouse}) ವಿದ್ಯಾಭ್ಯಾಸ ಮತ್ತು ಸಂತಾನ ಶ್ರೇಯಸ್ಸಿಗೆ ಪೂರಕ.`,
      travel: `${S.planet(Planet.rahu, lang)} (ಭಾವ ${rahuHouse}) ಮತ್ತು ${dashaPair} ದಶೆ ದೂರದ ಪ್ರಯಾಣ ಹಾಗೂ ವಿದೇಶಿ ಅವಕಾಶಗಳನ್ನು ಸೂಚಿಸುತ್ತವೆ.`,
      remedy: `ಪ್ರಮುಖ ಜೀವನ ರತ್ನ: ${gemText}. ಬೆಳಗಿನ ಸೂರ್ಯ ಅರ್ಘ್ಯ ಮತ್ತು ${h1Lord} ಮಂತ್ರ ಜಪ ಜಾತಕ ಸಮತೋಲನ ಹೆಚ್ಚಿಸುತ್ತದೆ.`,
    },
    zh: {
      overview: `${S.t('asc', lang)}: ${lagna} (${h1Lord})，${S.t('moon_sign', lang)}: ${moonSign}，${S.t('nakshatra', lang)}: ${nak} (${pada})。`,
      career: `第十宫主 ${h10Lord}、${S.planet(Planet.sun, lang)} (第${sunHouse}宫) 与 ${S.planet(Planet.saturn, lang)} (第${satHouse}宫) 在 ${dashaPair} 大运期间推动事业稳步发展。`,
      marriage: `第七宫主 ${h7Lord}、${S.planet(Planet.venus, lang)} (第${venHouse}宫) 与 ${S.planet(Planet.jupiter, lang)} (第${jupHouse}宫) 主导婚姻与伴侣和谐。`,
      wealth: `第二宫主 ${h2Lord}、${S.planet(Planet.jupiter, lang)} (第${jupHouse}宫) 与 ${S.planet(Planet.venus, lang)} (第${venHouse}宫) 显示有规划的稳健财富积累。`,
      health: `命主星 ${h1Lord} 与 ${S.planet(Planet.mars, lang)} (第${marsHouse}宫) 反映活力；规律作息与晨间调息有助恢复精力。`,
      edu: `第五宫主 ${h5Lord}、${S.planet(Planet.mercury, lang)} (第${mercHouse}宫) 与 ${S.planet(Planet.jupiter, lang)} (第${jupHouse}宫) 有利专注学业与子女福祉。`,
      travel: `${S.planet(Planet.rahu, lang)} (第${rahuHouse}宫) 与 ${dashaPair} 大运提示远行与跨境发展机会。`,
      remedy: `核心开运宝石：${gemText}。每日晨间敬日与念诵 ${h1Lord} 真言可增强命盘平衡。`,
    },
  };

  const t = msg[lang as Exclude<Lang, 'hi'>] || msg.en;
  let guidance = t.overview;
  if (isCareer) guidance = t.career;
  else if (isMarriage) guidance = t.marriage;
  else if (isWealth) guidance = t.wealth;
  else if (isHealth) guidance = t.health;
  else if (isEdu) guidance = t.edu;
  else if (isTravel) guidance = t.travel;
  else if (isRemedy) guidance = t.remedy;

  const transitLine = transits.sadeSati
    ? `${S.t('sade_sati_yes', lang)} — ${gemText}`
    : transits.dhaiya
    ? `${S.t('dhaiya_yes', lang)} — ${gemText}`
    : `${S.t('from_moon', lang)}: ${transits.saturnFromMoon} (${S.planet(Planet.saturn, lang)}) · ${gemText}`;

  const extraDetail =
    mode === 'detailed'
      ? `\n• ${tr(lang, 'अनुकूल समय व दिशा', 'Timing & Direction')}: ${dashaPair} — ${tr(lang, 'गुरु प्रभाव से पूर्व/उत्तर दिशा व गुरुवार शुभ हैं।', 'East/North directions and Thursdays remain supportive.')}`
      : '';

  return `${details.name} (${labelHeader}):\n\n• ${labelCore}: ${lagna} (${S.t('asc', lang)}), ${moonSign} (${S.t('moon_sign', lang)}), ${nak} (${pada})\n• ${labelDasha}: ${maha}${antar ? ` / ${antar}` : ''}${prat ? ` / ${prat}` : ''}\n• ${labelFocus}: ${guidance}${extraDetail}\n• ${labelRemedy}: ${transitLine}`;
}

export async function requestKundliAiAnswer(params: {
  question: string;
  history: KundliChatMessage[];
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  mode?: AiQuestionMode;
}): Promise<string> {
  const mode: AiQuestionMode = params.mode === 'detailed' ? 'detailed' : 'quick';

  // Answer immediately offline when disconnected or running inside offline local bundle
  if (
    typeof window !== 'undefined' &&
    (!/^https?:/.test(window.location.protocol) ||
      (typeof navigator !== 'undefined' && navigator.onLine === false))
  ) {
    return buildFreeLocalKundliAnswer({ ...params, mode });
  }

  const kundliContext = buildCompactKundliContext(
    params.chart,
    params.details,
    params.dashaList,
    params.transits,
    params.lang
  );

  const cleanedHistory = params.history
    .filter((m) => !m.isError)
    .slice(-4)
    .map((m) => ({ role: m.role, text: m.text }));

  try {
    const res = await fetch('/api/kundli-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: params.question,
        lang: params.lang,
        mode,
        history: cleanedHistory,
        kundliContext,
      }),
    });

    const isJson = (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
    if (res.ok && isJson) {
      const data = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
      if (data.answer) return data.answer;
    }
  } catch {
    // Fall through to Vercel/Netlify client key or offline Vedic answer
  }

  const browserAnswer = await callGeminiChatFromBrowser({
    question: params.question,
    lang: params.lang,
    mode,
    history: cleanedHistory,
    kundliContext,
  });
  if (browserAnswer) return browserAnswer;

  return buildFreeLocalKundliAnswer({ ...params, mode });
}
