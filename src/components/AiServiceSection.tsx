import React, { useState } from 'react';
import { ArrowRight, Bot, Cpu, Layers, Sparkles, Workflow } from 'lucide-react';

interface AiServiceItem {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  features: string[];
  stack: string;
  useCase: string;
  inquiryScope: string;
  icon: React.FC<{ className?: string }>;
}

const AI_SERVICES: AiServiceItem[] = [
  {
    id: 'ai-chatbot-rag',
    index: '01.',
    shortTitle: 'AI 챗봇 · RAG 지식 상담',
    title: '기업·기관 맞춤형 AI 챗봇 및 RAG 검색 어시스턴트',
    subtitle: '24시간 고객 응대 & 사내 문서 검색',
    description:
      '웹사이트에 축적된 공지사항, 기술 문서, 제품 매뉴얼, PDF 자료를 기반으로 정확한 근거와 함께 답변하는 맞춤형 AI 상담 챗봇을 구축합니다.',
    features: [
      '기업 FAQ·자료실·PDF 문서 자동 임베딩 및 최신화 파이프라인',
      '출처 문서 링크를 함께 제시하는 환각 최소화 RAG 아키텍처',
      '상담 요약 내역의 담당자 이메일·문의 DB 자동 전달',
    ],
    stack: 'Gemini API · Vector Search · React · Node.js',
    useCase: '보안 솔루션 문의, 대학 입학 안내, 포럼 규정 검색',
    inquiryScope: 'AI 서비스 · 맞춤형 챗봇 & RAG 구축',
    icon: Bot,
  },
  {
    id: 'ai-automation',
    index: '02.',
    shortTitle: 'AI 에이전트 · 업무 자동화',
    title: '반복 운영 업무를 대체하는 AI 에이전트 워크플로우',
    subtitle: '리드 분류 · 요약 · CMS 연동 자동화',
    description:
      '1인 기업과 소규모 팀이 본업에 집중할 수 있도록 고객 문의 분류, 견적 초안 생성, 주간 리포트 발송, CMS 게시물 등록을 자동화합니다.',
    features: [
      '웹사이트 문의 접수 시 AI 자동 의도 파악 및 초안 회신 생성',
      'Notion · Google Sheets · 이메일 · 메신저 간 양방향 워크플로우',
      '정기 세미나·뉴스레터 콘텐츠 수집 및 요약 자동화',
    ],
    stack: 'Function Calling · Webhook · REST API · Scheduler',
    useCase: '1인 기업 운영 자동화, B2B 영업 리드 트리아지',
    inquiryScope: 'AI 서비스 · 업무 자동화 에이전트',
    icon: Workflow,
  },
  {
    id: 'ai-mvp',
    index: '03.',
    shortTitle: 'AI 웹 서비스 · MVP 구축',
    title: '아이디어를 즉시 서비스로 전환하는 AI 웹 애플리케이션',
    subtitle: '기획·설계부터 실사용 런칭까지',
    description:
      '생성형 AI 기능을 핵심 가치로 삼는 웹 서비스를 빠르게 설계·구축합니다. 사용자 인증, 데이터 저장, 대시보드, 결제·운영 관리까지 실사용 수준으로 구현합니다.',
    features: [
      '사용자 시나리오 기반 IA 설계 및 반응형 웹 프론트엔드 구현',
      '멀티모달(텍스트·이미지·문서 분석) AI API 서버 프록시 연동',
      '운영 관리자 페이지(CMS) 및 사용자별 이력·결과 아카이브',
    ],
    stack: 'TypeScript · React · Express · Cloud DB',
    useCase: 'AI 진단 도구, 맞춤형 견적 계산기, SaaS 프로토타입',
    inquiryScope: 'AI 서비스 · AI 웹 서비스 MVP 개발',
    icon: Cpu,
  },
  {
    id: 'ai-content-engine',
    index: '04.',
    shortTitle: 'AI 멀티채널 콘텐츠 엔진',
    title: '브랜드 톤을 학습한 홍보·다국어 콘텐츠 생성 시스템',
    subtitle: '기술 칼럼 · 다국어 카탈로그 · SNS',
    description:
      '기업과 제품의 핵심 강점을 학습해 SEO 블로그 글, 다국어(영문·중문) 제품 소개, SNS 요약 포스트를 일관된 어조로 빠르게 생성합니다.',
    features: [
      '브랜드 가이드라인 및 전문 용어집을 반영한 프롬프트 파이프라인',
      '수출입·대학 사이트를 위한 한국어·영어·중국어 다국어 현지화',
      '홍보 마케팅 섹션과 연동되는 원소스 멀티유즈 발행 포맷',
    ],
    stack: 'Structured Output · Prompt Pipeline · CMS 연동',
    useCase: '수출입 B2B 카탈로그 번역, 주간 기술 블로그 발행',
    inquiryScope: 'AI 서비스 · AI 콘텐츠 생성 시스템',
    icon: Sparkles,
  },
];

interface AiServiceSectionProps {
  onSelectInquiryScope: (scope: string) => void;
}

export const AiServiceSection: React.FC<AiServiceSectionProps> = ({
  onSelectInquiryScope,
}) => {
  const [activeId, setActiveId] = useState<string>(AI_SERVICES[0].id);
  const current = AI_SERVICES.find((s) => s.id === activeId) || AI_SERVICES[0];
  const ActiveIcon = current.icon;

  return (
    <section
      id="ai-service"
      className="border-t border-slate-200 bg-gradient-to-b from-[#F4F7FF] to-[#EEF4FF]/65 py-16 text-[#0F172A] md:py-24 scroll-mt-16"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-semibold tracking-wider text-[#1E40AF]">
              AI 서비스 · AI SOLUTIONS &amp; AUTOMATION
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance] md:text-4xl">
              웹사이트에 지능과 자동화를 더하는
              <br className="hidden sm:inline" />
              실전형 AI 서비스 구축
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            단순 데모가 아닌 실제 비즈니스 운영에 바로 투입할 수 있는 AI 챗봇, 업무
            자동화 에이전트, AI 기반 웹 서비스 MVP를 설계하고 개발합니다.
          </p>
        </div>

        {/* 4 Service Cards Selector Grid */}
        <div
          role="tablist"
          aria-label="AI 서비스 항목 선택"
          className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {AI_SERVICES.map((service) => {
            const isActive = service.id === current.id;
            const Icon = service.icon;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(service.id)}
                className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#1E40AF] bg-white text-[#0F172A] shadow-md ring-1 ring-[#1E40AF]/15'
                    : 'border-slate-200/90 bg-white/75 text-slate-700 hover:border-slate-300 hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                <div className="mb-3 flex w-full items-center justify-between">
                  <span
                    className={`font-mono-tabular text-xs font-semibold ${
                      isActive ? 'text-[#1E40AF]' : 'text-slate-400'
                    }`}
                  >
                    {service.index}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-[#1E40AF]' : 'text-slate-400'}`}
                  />
                </div>
                <div className="font-display mb-1 text-base font-bold tracking-tight">
                  {service.shortTitle}
                </div>
                <div className="text-xs text-slate-500">{service.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Selected AI Service Detailed Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-9">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="mb-3 flex items-center gap-2.5 text-xs font-medium text-slate-500">
                <ActiveIcon className="h-4 w-4 text-[#1E40AF]" />
                <span className="font-mono-tabular font-semibold text-[#1E40AF]">
                  {current.index}
                </span>
                <span aria-hidden="true">·</span>
                <span>{current.subtitle}</span>
              </div>

              <h3 className="font-display mb-3 text-2xl font-bold tracking-tight text-[#0F172A] md:text-3xl">
                {current.title}
              </h3>

              <p className="mb-6 text-sm leading-relaxed text-slate-600 md:text-base">
                {current.description}
              </p>

              <ul className="space-y-2.5 border-t border-slate-100 pt-5">
                {current.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 lg:col-span-5">
              <dl className="space-y-4">
                <div>
                  <dt className="mb-1 text-xs font-medium text-slate-500">적용 기술 스택</dt>
                  <dd className="font-mono-tabular text-xs font-semibold text-[#0F172A]">
                    {current.stack}
                  </dd>
                </div>
                <div className="border-t border-slate-200 pt-4">
                  <dt className="mb-1 text-xs font-medium text-slate-500">주요 활용 사례</dt>
                  <dd className="text-sm font-medium leading-relaxed text-slate-800">
                    {current.useCase}
                  </dd>
                </div>
              </dl>

              <div className="mt-7 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={() => onSelectInquiryScope(current.inquiryScope)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
                >
                  <span>이 AI 서비스 도입 문의하기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
