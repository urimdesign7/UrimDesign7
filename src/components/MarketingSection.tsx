import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';

export interface MarketingChannel {
  id: string;
  index: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  webSynergy: string;
  targetMetric: string;
  inquiryScope: string;
}

const MARKETING_CHANNELS: MarketingChannel[] = [
  {
    id: 'seo',
    index: '01.',
    tabLabel: '검색엔진 최적화 (SEO)',
    title: '검색 유입을 부르는 기술적 SEO · 정보구조',
    subtitle: '자연 검색 유입 & 구조화 데이터',
    description:
      '웹사이트 기획·설계 단계부터 검색엔진이 이해하기 쉬운 시맨틱 마크업, 메타데이터, OpenGraph 및 산업별 핵심 키워드 랜딩 페이지를 구축합니다.',
    deliverables: [
      '산업군 핵심 키워드 리서치 및 랜딩 페이지 IA 매핑',
      '메타 태그 · OpenGraph · 사이트맵(Sitemap) 기술 적용',
      '기관·기업 신뢰도 강화를 위한 검색 스니펫 최적화',
    ],
    webSynergy: '그누보드5 · WordPress · React 구축 시 초기 SEO 구조 일괄 반영',
    targetMetric: '구축 후 자연 검색 노출 키워드 및 유입 경로 확보',
    inquiryScope: '홍보 마케팅 · SEO & 검색 유입',
  },
  {
    id: 'content',
    index: '02.',
    tabLabel: 'AI 콘텐츠 · SNS 브랜딩',
    title: 'AI 워크플로우 기반 멀티채널 콘텐츠 마케팅',
    subtitle: '블로그 · 쇼츠 · 카드뉴스 자동화',
    description:
      'AI 1인 기업이 지속 가능하게 홍보할 수 있도록 브랜드 보이스에 맞춘 기술 칼럼, 서비스 소개 영상(Shorts), SNS 콘텐츠 파이프라인을 설계합니다.',
    deliverables: [
      '서비스 특장점 중심의 브랜드 스토리텔링 & 카피라이팅',
      '블로그 아티클 · 뉴스룸 · 포트폴리오 케이스 스터디 제작',
      '유튜브 쇼츠 · 인스타그램 · 링크드인 채널별 포맷 리사이징',
    ],
    webSynergy: '사이트 내 CMS 뉴스룸/자료실과 외부 SNS 채널 간 원소스 멀티유즈',
    targetMetric: '주간 단위 콘텐츠 발행 속도 3배 이상 효율화',
    inquiryScope: '홍보 마케팅 · AI 콘텐츠 & 브랜딩',
  },
  {
    id: 'performance',
    index: '03.',
    tabLabel: '퍼포먼스 · 리드 전환 퍼널',
    title: '방문자를 실제 문의로 바꾸는 전환 퍼널 설계',
    subtitle: '전환 동선 · CTA · 리드 캡처',
    description:
      '유입된 트래픽이 이탈하지 않도록 서비스 신뢰 증거(구축 사례·지표)와 문의 폼의 접점을 배치하고, 광고 랜딩별 전환 성과를 측정합니다.',
    deliverables: [
      '방문자 유입 경로별 맞춤형 랜딩 화면 및 CTA 동선 설계',
      'GA4 · 픽셀 기반 전환 이벤트 및 이탈 구간 트래킹',
      'A/B 테스트용 핵심 카피 및 히어로 오퍼레이션 최적화',
    ],
    webSynergy: '구축된 기업·커머스 사이트의 문의 폼 및 카탈로그와 직접 연동',
    targetMetric: '방문 대비 상담·견적 문의 전환 동선 단축',
    inquiryScope: '홍보 마케팅 · 퍼포먼스 & 리드 퍼널',
  },
  {
    id: 'b2b-pr',
    index: '04.',
    tabLabel: 'B2B 홍보 · 뉴스레터 PR',
    title: '공공·기업 고객을 설득하는 B2B 커뮤니케이션',
    subtitle: '포럼 · 세미나 · 파트너십 홍보',
    description:
      '보안 기업, 협의체, 수출입 제조사와 같은 B2B·공공 도메인에 맞춰 백서, 세미나 초청, 정기 뉴스레터 및 바이어 제안용 디지털 브로슈어를 운영합니다.',
    deliverables: [
      '세미나 · 컨퍼런스 · 포럼 행사 홍보 페이지 및 참가 등록 동선',
      '구축 실적 및 기술 백서 기반의 B2B 제안 아카이브 구성',
      '구독자·회원사 대상 정기 뉴스레터 및 리마인드 캠페인',
    ],
    webSynergy: '한국침해대응본부·CPO 포럼 등 협회/기관 웹 포털 운영 노하우 접목',
    targetMetric: '회원사·바이어 재방문율 및 세미나 참여율 제고',
    inquiryScope: '홍보 마케팅 · B2B PR & 뉴스레터',
  },
];

const SYNERGY_CASES = [
  {
    domain: '보안 · 협회 · 포럼',
    headline: '신뢰 기반의 B2B 리드 확보',
    detail:
      '펜타시큐리티, 한국침해대응본부, CPO 포럼 등 전문성이 핵심인 분야에서는 자료실·세미나 아카이브와 검색 노출(SEO)을 결합해 전문 고객 문의를 유도합니다.',
  },
  {
    domain: '대학 · 교육 기관',
    headline: '다국어 입학 홍보 및 유입 확대',
    detail:
      '몽골 통야호 대학, 연변과기대학 사례처럼 학과 정보 탐색 동선을 단순화하고 SNS·홍보 콘텐츠와 연결해 예비 학생과 학부모의 접근성을 높입니다.',
  },
  {
    domain: '수출입 · 기업 커머스',
    headline: '글로벌 바이어 카탈로그 전환',
    detail:
      'Chenknock, GMK, 코마틱 코리아, Casa Marin 등 제품 경쟁력을 명확한 카탈로그와 즉각적인 견적 문의 동선으로 연결해 영업 파이프라인을 만듭니다.',
  },
];

interface MarketingSectionProps {
  onSelectInquiryScope: (scope: string) => void;
}

export const MarketingSection: React.FC<MarketingSectionProps> = ({
  onSelectInquiryScope,
}) => {
  const [activeId, setActiveId] = useState<string>(MARKETING_CHANNELS[0].id);
  const current =
    MARKETING_CHANNELS.find((c) => c.id === activeId) || MARKETING_CHANNELS[0];

  return (
    <section
      id="marketing"
      className="border-t border-neutral-200 bg-white py-16 md:py-24 scroll-mt-16"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Section Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-semibold tracking-wider text-[#1E40AF]">
              홍보 마케팅 · PROMOTION &amp; GROWTH
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0A0A0A] [text-wrap:balance] md:text-4xl">
              잘 만든 웹사이트가 비즈니스로 이어지도록,
              <br className="hidden sm:inline" />
              AI 1인 기업 맞춤형 홍보 마케팅
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-neutral-600">
            기획·구축으로 끝내지 않습니다. 검색 노출(SEO), AI 콘텐츠 제작, 전환 퍼널,
            B2B PR까지 서비스 오픈 이후의 실제 고객 유입을 함께 설계합니다.
          </p>
        </div>

        {/* Interactive Channel Selector + Detail Panel */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: 4 Channel Selector Tabs */}
          <div
            role="tablist"
            aria-label="홍보 마케팅 실행 영역"
            className="flex flex-col gap-2.5 lg:col-span-5"
          >
            {MARKETING_CHANNELS.map((channel) => {
              const isActive = channel.id === current.id;
              return (
                <button
                  key={channel.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveId(channel.id)}
                  className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'border-[#1E40AF] bg-[#1E40AF] text-white shadow-sm'
                      : 'border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="mb-1.5 flex w-full items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-mono-tabular font-semibold ${
                        isActive ? 'text-blue-100' : 'text-[#1E40AF]'
                      }`}
                    >
                      {channel.index}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        isActive ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {channel.subtitle}
                    </span>
                  </div>
                  <div className="font-display text-base font-bold tracking-tight">
                    {channel.tabLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Channel Strategy Breakdown */}
          <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-6 md:p-8 lg:col-span-7">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-neutral-500">
                <span className="font-mono-tabular font-semibold text-[#1E40AF]">
                  {current.index}
                </span>
                <span aria-hidden="true">·</span>
                <span>{current.subtitle}</span>
              </div>

              <h3 className="font-display mb-3 text-2xl font-bold tracking-tight text-[#0A0A0A]">
                {current.title}
              </h3>

              <p className="mb-6 text-sm leading-relaxed text-neutral-600 md:text-base">
                {current.description}
              </p>

              {/* Concrete Deliverables */}
              <div className="mb-6 border-t border-neutral-200 pt-5">
                <h4 className="mb-3 text-xs font-semibold tracking-wide text-neutral-500">
                  핵심 실행 항목
                </h4>
                <ul className="space-y-2.5">
                  {current.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-neutral-800"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Web Synergy & Expected Outcome */}
              <dl className="grid grid-cols-1 gap-4 border-t border-neutral-200 pt-5 sm:grid-cols-2">
                <div>
                  <dt className="mb-1 text-xs font-medium text-neutral-500">
                    웹 기획·설계 연계
                  </dt>
                  <dd className="text-xs font-semibold leading-relaxed text-[#0A0A0A]">
                    {current.webSynergy}
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-xs font-medium text-neutral-500">
                    핵심 목표 지표
                  </dt>
                  <dd className="text-xs font-semibold leading-relaxed text-[#0A0A0A]">
                    {current.targetMetric}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-200 pt-5">
              <span className="text-xs text-neutral-500">
                웹사이트 구축과 홍보 마케팅 동시 진행 가능
              </span>
              <button
                type="button"
                onClick={() => onSelectInquiryScope(current.inquiryScope)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
              >
                <span>이 마케팅 전략으로 상담하기</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Web x Marketing Domain Synergy Row */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {SYNERGY_CASES.map((item) => (
            <div
              key={item.domain}
              className="rounded-2xl border border-neutral-200 bg-white p-6"
            >
              <div className="mb-2 text-xs font-semibold text-[#1E40AF]">
                {item.domain}
              </div>
              <h3 className="font-display mb-2 text-lg font-bold tracking-tight text-[#0A0A0A]">
                {item.headline}
              </h3>
              <p className="text-sm leading-relaxed text-neutral-600">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
