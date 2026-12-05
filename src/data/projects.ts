export type ProjectCategory =
  | '전체'
  | '보안 · 기관'
  | '대학 · 교육'
  | '기업 · 커머스'
  | '선교 · 단체'
  | '공공 · CMS · MIS';

export interface ProjectItem {
  id: string;
  title: string;
  client: string;
  tool: string;
  scope: string;
  category: Exclude<ProjectCategory, '전체'>;
  summary: string;
  liveUrl?: string;
  modules?: string[];
  images: string[];
  featured?: boolean;
}

export const CATEGORIES: ProjectCategory[] = [
  '전체',
  '보안 · 기관',
  '대학 · 교육',
  '기업 · 커머스',
  '선교 · 단체',
  '공공 · CMS · MIS',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'concert-renewal',
    title: '한국침해 대응본부 사이트 리뉴얼',
    client: '한국 침해대응 본부',
    tool: '그누보드5 · XAMPP · MariaDB',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '보안 · 기관',
    summary:
      '국내 정보보호 침해사고 대응 협의체의 공식 포털 리뉴얼. 회원사 정보 공유, 보안 세미나 안내 및 자료실 아키텍처를 전면 재설계했습니다.',
    liveUrl: 'https://www.concert.or.kr/',
    images: [
      '/projects/proj_5_172a755b.png',
      '/projects/proj_6_172a755b.png',
      '/projects/proj_7_172a755b.png',
    ],
    featured: true,
  },
  {
    id: 'pgi-mission',
    title: 'PGI 선교회 — Prayer of Golden Incense',
    client: 'PGI 선교회 (KAICAM 소속)',
    tool: 'React · TypeScript · Tailwind CSS · Vite',
    scope: '기획, 설계, 디자인, 풀스택 개발, 배포',
    category: '선교 · 단체',
    summary:
      '복음 증거와 예배로 분향단의 기도를 채워 나가는 사명 공동체 PGI 선교회 공식 웹사이트 구축. 5대 핵심 사역, 컨퍼런스 아카이브, 예배 일정 및 유튜브 스트리밍 연동을 구현했습니다.',
    liveUrl: 'https://urimdesign7.github.io/pgi/',
    modules: [
      '비전 · 선언문',
      '핵심 5대 사역',
      '갤러리 · 컨퍼런스',
      '일정 · 화요예배 안내',
      '유튜브 스트리밍 연동',
    ],
    images: [
      '/projects/proj_16_pgi_1.jpg',
      '/projects/proj_17_pgi_2.jpg',
      '/projects/proj_18_pgi_3.jpg',
    ],
  },
  {
    id: 'urimhouse-atelier',
    title: '우림하우스 — 쌀 브레드 & 쌀 구움과자',
    client: '우림하우스 공방 (@urimday)',
    tool: 'React · TypeScript · Tailwind CSS · Firebase · Vite',
    scope: '기획, 설계, 디자인, 풀스택 개발, 배포',
    category: '기업 · 커머스',
    summary:
      '순수 국내산 쌀 글루텐 프리 디저트와 비건 통밀빵을 굽는 우림하우스 공방(@urimday) 공식 웹사이트 구축. 시그니처 쌀 케이크·구움과자 쇼케이스, 베이킹 클래스 커리큘럼·FAQ, 공방 일기, Google 로그인 기반 클래스 문의 접수 및 관리자 문의 관리 기능을 구현했습니다.',
    liveUrl: 'https://urimdesign7.github.io/urimhouse/',
    modules: [
      '시그니처 쌀 케이크 · 구움과자',
      '베이킹 클래스 · FAQ',
      '공방 일기 · 레시피',
      'Google 로그인 클래스 문의',
      '관리자 문의 관리',
    ],
    images: [
      '/projects/proj_19_urimhouse_1.jpg',
      '/projects/proj_20_urimhouse_2.jpg',
      '/projects/proj_21_urimhouse_3.jpg',
    ],
  },
  {
    id: 'pentasecurity-multi',
    title: '펜타시큐리티 사이트 구축 외 다수',
    client: '펜타시큐리티',
    tool: 'WordPress',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '보안 · 기관',
    summary:
      '엔터프라이즈 정보보안 선도 기업의 다국어 제품 소개 및 기업 웹사이트 구축. 솔루션별 아키텍처 정리와 리드 전환 동선을 설계했습니다.',
    images: ['/projects/proj_1_190a755b.png'],
  },
  {
    id: 'guardians-build',
    title: '가디언즈 사이트 구축',
    client: '펜타시큐리티',
    tool: 'WordPress',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '보안 · 기관',
    summary:
      '보안 서비스 브랜드 가디언즈의 웹 플랫폼 구축. 직관적인 서비스 탐색 구조와 관리자 운영 편의성을 고려한 WordPress 커스텀 테마를 적용했습니다.',
    images: [
      '/projects/proj_2_190a755b.png',
      '/projects/proj_3_173a755b.jpg',
    ],
  },
  {
    id: 'cpoforum-renewal',
    title: '한국 CPO 포럼 사이트 리뉴얼',
    client: '한국 CPM 포럼',
    tool: '그누보드5 · XAMPP · MariaDB',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '보안 · 기관',
    summary:
      '최고개인정보보호책임자(CPO) 포럼 공식 웹사이트 리뉴얼. 정책 세미나 아카이브와 회원 커뮤니티 운영 기능을 체계화했습니다.',
    liveUrl: 'https://www.cpoforum.or.kr/',
    images: ['/projects/proj_8_172a755b.png'],
  },
  {
    id: 'tongyaho-univ',
    title: '몽골 통야호 대학',
    client: '디바인 테트',
    tool: 'WordPress',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '대학 · 교육',
    summary:
      '해외 교육 기관을 위한 다국어 대학 공식 웹사이트 구축. 학과 안내, 입학 정보, 캠퍼스 소식을 효율적으로 관리할 수 있는 정보 구조를 구현했습니다.',
    images: ['/projects/proj_4_190a755b.jpg'],
  },
  {
    id: 'yust-univ',
    title: '중국 연변과기대학',
    client: '중국 연변과기대학',
    tool: 'Web Architecture · CMS',
    scope: '웹사이트 구축',
    category: '대학 · 교육',
    summary:
      '국제 대학 캠퍼스의 비전과 학사 정보를 전달하는 공식 웹 플랫폼. 교내 공지 및 학부별 콘텐츠의 접근성을 중심으로 화면을 구성했습니다.',
    images: ['/projects/proj_9_190a755b.png'],
  },
  {
    id: 'chenknock-platform',
    title: 'Chenknock.com',
    client: 'Chenknock',
    tool: 'Java 플랫폼',
    scope: '개발, 기획',
    category: '기업 · 커머스',
    summary:
      'Java 플랫폼 기반의 글로벌 비즈니스 및 커머스 웹 서비스 기획·개발. 안정적인 서버 아키텍처와 멀티 페이지 사용자 경험을 구축했습니다.',
    images: [
      '/projects/proj_11_173a755b.png',
      '/projects/proj_12_173a755b.png',
      '/projects/proj_13_173a755b.png',
    ],
  },
  {
    id: 'gmk-trade',
    title: 'GMK 수출입 사이트',
    client: 'GMK',
    tool: 'Web Architecture · CMS',
    scope: '웹사이트 구축',
    category: '기업 · 커머스',
    summary:
      '글로벌 수출입 기업의 B2B 파트너십 및 제품 카탈로그 웹사이트. 해외 바이어가 제품 사양과 수출 문의에 빠르게 도달하도록 설계했습니다.',
    images: ['/projects/proj_10_190a755b.png'],
  },
  {
    id: 'comatic-korea',
    title: '(주) 코마틱 코리아',
    client: '(주) 코마틱 코리아',
    tool: 'Web Architecture · CMS',
    scope: '웹사이트 구축',
    category: '기업 · 커머스',
    summary:
      '산업 설비 및 수출입 전문 기업의 브랜드 아이덴티티를 반영한 기업 웹사이트. 제품 라인업과 기술 지원 정보를 직관적으로 배치했습니다.',
    images: ['/projects/proj_14_190a755b.png'],
  },
  {
    id: 'casa-marin',
    title: 'Casa Marin Inc',
    client: 'CASA INC',
    tool: 'Web Design · Build',
    scope: '웹사이트 기획 및 구축',
    category: '기업 · 커머스',
    summary:
      'CASA INC의 브랜드 쇼케이스 및 기업 웹사이트 구축. 제품의 톤앤매너에 맞춘 에디토리얼 레이아웃과 스토리텔링 섹션을 구현했습니다.',
    images: ['/projects/proj_15_1bea755b.png'],
  },
  {
    id: 'fmksystem-cms',
    title: 'fmkSystem ( CMS )',
    client: '포커스미디어',
    tool: 'PaaS-TA · JBoss · CUBRID',
    scope: '기획 및 설계, PMO',
    category: '공공 · CMS · MIS',
    summary:
      '포커스미디어의 대규모 미디어 콘텐츠 운영을 위한 PaaS-TA 클라우드 환경 기반 CMS 기획·설계 및 PMO 프로젝트입니다.',
    images: ['/src/assets/images/fmksystem_cms_visual_1795384976664.jpg'],
  },
  {
    id: 'kwater-cms',
    title: '한국수자원공사 CMS',
    client: '한국수자원공사',
    tool: 'CodeIgniter · PHP · XAMPP · 파일 I/O',
    scope: '개발, 기획, 설계, 분석, 베타-테스트',
    category: '공공 · CMS · MIS',
    summary:
      '공공기관 콘텐츠 통합 관리를 위한 CodeIgniter PHP 기반 CMS 구축. 파일 I/O 처리 구조 분석부터 베타 테스트까지 전 과정을 수행했습니다.',
    images: ['/src/assets/images/kwater_cms_visual_1795384977210.jpg'],
  },
  {
    id: 'gemis-mis',
    title: 'GeMiS 개발 및 설계',
    client: '삼보소프트웨어',
    tool: 'MIS 통합 아키텍처',
    scope: '전과정 참여',
    category: '공공 · CMS · MIS',
    summary:
      '기업의 핵심 운영 데이터를 통합 관리하는 MIS(경영정보시스템) 전과정 설계 및 개발 프로젝트입니다.',
    modules: ['자재관리', '재고관리', '재정관리', '급여관리', '인사관리'],
    images: ['/src/assets/images/gemis_erp_visual_1795384976892.jpg'],
  },
];

export const MARQUEE_ITEMS = [
  '펜타시큐리티',
  '한국침해대응본부 (CONCERT)',
  '한국 CPO 포럼',
  '한국수자원공사 (K-water)',
  '포커스미디어',
  '삼보소프트웨어',
  '(주) 코마틱 코리아',
  '디바인 테트',
  'Chenknock',
  'GMK',
  'CASA INC',
  '중국 연변과기대학',
  '몽골 통야호 대학',
  'PGI 선교회',
  '우림하우스 (@urimday)',
];

export const CAPABILITIES = [
  {
    number: '01.',
    title: 'Web Site 기획 및 정보구조(IA) 설계',
    description:
      '비즈니스 목표와 사용자 여정을 분석해 메뉴 트리, 화면 설계서(IA), 기능 명세를 명확히 구조화합니다.',
    evidence: '전체 15개 프로젝트 기획·설계 리드',
  },
  {
    number: '02.',
    title: 'CMS · 맞춤형 모던 웹 플랫폼 구축',
    description:
      'React, Next.js, TypeScript, Node.js, Tailwind CSS, Cloud DB 등 최신 모던 웹 스택부터 WordPress, 그누보드5, CodeIgniter, Java까지 기관과 기업의 운영 환경에 최적화된 기술 스택으로 구축합니다.',
    evidence: '모던 풀스택(React·Next.js) · CMS · PaaS-TA/MIS 다수 구축',
  },
  {
    number: '03.',
    title: 'SEO · AI 콘텐츠 홍보 마케팅',
    description:
      '오픈 직후 고객 유입이 이루어지도록 기술적 검색 최적화(SEO), AI 콘텐츠 제작, SNS·B2B PR 채널을 연계합니다.',
    evidence: '웹사이트 구축 × 검색·콘텐츠 유입 통합 설계',
  },
  {
    number: '04.',
    title: '베타 테스트 · PMO 및 전환 최적화',
    description:
      '요구사항 분석, 통합 베타 테스트, 일정·품질 PMO부터 오픈 후 리드 전환 데이터 개선까지 원스톱으로 책임집니다.',
    evidence: 'AI 1인 기업 · 기관 대상 End-to-End 수행',
  },
];
