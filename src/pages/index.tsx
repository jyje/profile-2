import {useEffect, useMemo, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';

import curation from '@site/src/generated/curation.json';
import tagRegistryData from '@site/src/generated/tags.json';
import {localDate, pickForDay, type CuratedItem} from '@site/src/utils/daily-curation';
import HomeQuickLinks from '@site/src/components/HomeQuickLinks';
import {IconArticle, IconBooks, IconBriefcase, IconFileCv, IconFlask, IconRefresh, IconTrophy, IconUserCircle} from '@tabler/icons-react';
import styles from './index.module.css';

type Catalog = {
  recommendations: Record<string, {blog: CuratedItem[]; wiki: CuratedItem[]}>;
  counts: {dailyRandom: number; latestBlog: number; latestUpdated: number};
};

type TagRegistry = {
  tags?: Record<string, {label?: string}>;
};

type TopicSummary = {
  slug: string;
  label: string;
  count: number;
};

type Copy = {
  description: string;
  identity: string;
  authorName: string;
  introduction: string;
  resume: string;
  experience: string;
  achievements: string;
  labs: string;
  about: string;
  blog: string;
  wiki: string;
  recentPosts: string;
  allPosts: string;
  recentWiki: string;
  wikiMore: string;
  randomNote: string;
  shuffle: string;
  shuffleTooltip: string;
  topTags: string;
  allTags: string;
};

const CATALOG = curation as Catalog;
const TAG_REGISTRY = (tagRegistryData as TagRegistry)?.tags ?? {};

const COPY: Record<string, Copy> = {
  ko: {
    description: 'AI와 클라우드에 대한 지식과 경험을 기록합니다.',
    identity: 'AI 플랫폼 엔지니어',
    authorName: '전제영',
    resume: '이력서',
    experience: '경험',
    achievements: '성취',
    introduction: 'AI 플랫폼과 클라우드 시스템을 만들고 운영한 경험, 다시 참고할 지식, 진행 중인 실험을 기록합니다.',
    labs: '실험실',
    about: '소개',
    blog: '블로그',
    wiki: '위키',
    recentPosts: '최근 블로그 글',
    allPosts: '모든 글 보기 →',
    recentWiki: '최근 수정된 위키',
    wikiMore: '위키 →',
    randomNote: '오늘의 랜덤 문서',
    shuffle: '다른 문서',
    shuffleTooltip: 'Fisher-Yates 셔플: 오늘 날짜와 횟수를 시드로 블로그·위키 문서 중 하나를 선택합니다.',
    topTags: '주요 태그',
    allTags: '전체 →',
  },
  en: {
    description: 'Notes on my knowledge and experience in AI and cloud.',
    identity: 'AI Platform Engineer',
    authorName: 'Jeayoung Jeon',
    resume: 'Resume',
    experience: 'Careers',
    achievements: 'Achievements',
    introduction: 'A record of building and operating AI platform and cloud systems, reusable knowledge, and ongoing experiments.',
    labs: 'Labs',
    about: 'About',
    blog: 'Blog',
    wiki: 'Wiki',
    recentPosts: 'Recent posts',
    allPosts: 'All posts →',
    recentWiki: 'Recently updated wiki',
    wikiMore: 'Wiki →',
    randomNote: 'Random note',
    shuffle: 'Shuffle',
    shuffleTooltip: 'Fisher-Yates shuffle: uses today’s date and shuffle count to pick a blog post or wiki note.',
    topTags: 'Top tags',
    allTags: 'All →',
  },
};

function formatFullDate(day: string | null, locale: string): string {
  if (!day) return '';
  const date = new Date(day.includes('T') ? day : `${day}T12:00:00`);
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatShortDate(day: string | null, locale: string): string {
  if (!day) return '';
  const date = new Date(day.includes('T') ? day : `${day}T12:00:00`);
  if (locale === 'ko') {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}.${month}`;
  }
  return new Intl.DateTimeFormat('en-US', {year: 'numeric', month: 'short'}).format(date);
}

function topTopics(pools: Catalog['recommendations'][string], limit = 10): TopicSummary[] {
  const counts = new Map<string, number>();
  for (const item of [...pools.blog, ...pools.wiki]) {
    for (const slug of item.tags ?? []) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([slug]) => Boolean(TAG_REGISTRY[slug]?.label))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([slug, count]) => ({
      slug,
      label: TAG_REGISTRY[slug]?.label ?? slug,
      count,
    }));
}

function itemHref(item: CuratedItem, locale: string, rootBase: string): string {
  const path = locale === 'en' && item.sourceLocale === 'ko' ? `/en${item.url}` : item.url;
  return rootBase + path.slice(1);
}

export default function Home(): ReactNode {
  const {
    i18n: {currentLocale, defaultLocale},
    siteConfig: {baseUrl},
  } = useDocusaurusContext();
  const locale = currentLocale in CATALOG.recommendations ? currentLocale : 'en';
  const copy = COPY[locale] ?? COPY.en;
  const localeSuffix = currentLocale === defaultLocale ? '' : `${currentLocale}/`;
  const rootBase = localeSuffix && baseUrl.endsWith(localeSuffix)
    ? baseUrl.slice(0, -localeSuffix.length)
    : baseUrl;

  const pools = CATALOG.recommendations[locale];
  const latestBlogs = useMemo(() => pools.blog.slice(0, 6), [pools]);
  const latestWikis = useMemo(() => pools.wiki.slice(0, 6), [pools]);
  const topics = useMemo(() => topTopics(pools, 10), [pools]);
  const allItems = useMemo(() => [...pools.blog, ...pools.wiki], [pools]);

  const [today, setToday] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [randomItem, setRandomItem] = useState<CuratedItem | null>(() => pools.wiki[0] ?? pools.blog[0] ?? null);

  useEffect(() => {
    let currentDay = localDate();
    setToday(currentDay);
    setRefreshCount(0);
    setRandomItem(pickForDay(allItems, 1, currentDay, 'home-random-0')[0] ?? null);
    const timer = window.setInterval(() => {
      const nextDay = localDate();
      if (nextDay !== currentDay) {
        currentDay = nextDay;
        setToday(nextDay);
        setRefreshCount(0);
        setRandomItem(pickForDay(allItems, 1, nextDay, 'home-random-0')[0] ?? null);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [allItems]);

  const shuffleRandom = () => {
    const nextDay = localDate();
    const nextCount = nextDay === today ? refreshCount + 1 : 1;
    const candidates = randomItem && allItems.length > 1
      ? allItems.filter((item) => item.url !== randomItem.url)
      : allItems;
    setToday(nextDay);
    setRefreshCount(nextCount);
    setRandomItem(pickForDay(candidates, 1, nextDay, `home-random-${nextCount}`)[0] ?? null);
  };

  return (
    <Layout description={copy.description}>
      <main>
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={`container ${styles.heroInner}`}>
            <h1 className={styles.siteTitle} id="home-title">jyje.online</h1>
            <p className={styles.introduction}>{copy.introduction}</p>
            <p className={styles.author} id="home-author">
              {'- '}
              {locale === 'ko' ? (
                <><span>{copy.identity}</span>{' '}<Link to="/about" rel="author"><strong>{copy.authorName}</strong></Link></>
              ) : (
                <><Link to="/about" rel="author"><strong>{copy.authorName}</strong></Link>{', '}<span>{copy.identity}</span></>
              )}
            </p>
            <HomeQuickLinks
              ariaLabel={locale === 'ko' ? '사이트 메뉴' : 'Site navigation'}
              items={[
                {to: '/about', label: copy.about, icon: <IconUserCircle size={22} stroke={1.75} />, emphasis: true},
                {to: '/about/resume', label: copy.resume, icon: <IconFileCv size={22} stroke={1.75} />, groupEnd: true},
                {to: '/blog', label: copy.blog, icon: <IconArticle size={22} stroke={1.75} />, emphasis: true},
                {to: '/tags/careers', label: copy.experience, icon: <IconBriefcase size={22} stroke={1.75} />},
                {to: '/tags/achievements', label: copy.achievements, icon: <IconTrophy size={22} stroke={1.75} />, groupEnd: true},
                {to: '/wiki', label: copy.wiki, icon: <IconBooks size={22} stroke={1.75} />, emphasis: true, groupEnd: true},
                {to: '/labs', label: copy.labs, icon: <IconFlask size={22} stroke={1.75} />, emphasis: true},
              ]}
            />
          </div>
        </section>

        <div className={`container ${styles.main}`}>
          <div className={styles.streamLayout}>
            <section className={styles.streamSection} aria-labelledby="home-recommendations">
              <div className={styles.sectionHeaderRow}>
                <h2 className={styles.sectionTitle} id="home-recommendations">{copy.recentPosts}</h2>
                <Link to="/blog" className={styles.moreLink}>{copy.allPosts}</Link>
              </div>
              <ul className={styles.streamList}>
                {latestBlogs.map((item) => (
                  <li key={item.id} className={styles.streamItem}>
                    <a className={styles.streamLink} href={itemHref(item, locale, rootBase)}>
                      <span className={styles.streamDate}>{formatFullDate(item.date, locale)}</span>
                      <strong className={styles.streamTitle}>{item.title}</strong>
                      {item.description && <span className={styles.streamDesc}>{item.description}</span>}
                    </a>
                    {locale === 'en' && item.sourceLocale === 'ko' && (
                      <a
                        className={styles.sourceFlagLink}
                        href={rootBase + item.url.slice(1)}
                        aria-label="Open Korean page"
                        title="Open Korean page"
                      >
                        🇰🇷
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <aside className={styles.sidebarStack} aria-label={locale === 'ko' ? '위키 및 주제 탐색' : 'Wiki and topic navigation'}>
              <div className={styles.sidebarBlock}>
                <div className={styles.sectionHeaderRow}>
                  <h2 className={styles.sectionTitle}>{copy.recentWiki}</h2>
                  <Link to="/wiki" className={styles.moreLink}>{copy.wikiMore}</Link>
                </div>
                <ul className={styles.plainList}>
                  {latestWikis.map((item) => (
                    <li key={item.id}>
                      <a className={styles.entryLink} href={itemHref(item, locale, rootBase)}>
                        <span className={styles.entryRow}>
                          <span className={styles.entryTitle}>{item.title}</span>
                          <span className={styles.entryDate}>{formatShortDate(item.lastUpdatedAt, locale)}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {randomItem && (
                <div className={styles.sidebarBlock}>
                  <div className={styles.randomHeader}>
                    <h2 className={styles.sectionTitle}>{copy.randomNote}</h2>
                    <button
                      type="button"
                      className={styles.shuffleButton}
                      onClick={shuffleRandom}
                      aria-label={copy.shuffle}
                      title={copy.shuffleTooltip}
                    >
                      <IconRefresh size={14} stroke={1.8} aria-hidden="true" />
                      <span>{copy.shuffle}</span>
                    </button>
                  </div>
                  <div aria-live="polite">
                    <a className={styles.entryLink} href={itemHref(randomItem, locale, rootBase)}>
                      <span className={styles.entryTitle}>{randomItem.title}</span>
                      {randomItem.description && <span className={styles.entryDesc}>{randomItem.description}</span>}
                    </a>
                  </div>
                </div>
              )}

              <div className={styles.sidebarBlock}>
                <div className={styles.sectionHeaderRow}>
                  <h2 className={styles.sectionTitle}>{copy.topTags}</h2>
                  <Link to="/tags" className={styles.moreLink}>{copy.allTags}</Link>
                </div>
                <ul className={styles.topicList}>
                  {topics.map((topic) => (
                    <li key={topic.slug}>
                      <Link to={`/tags/${topic.slug}`} className={styles.topicLink}>
                        <span>{topic.label}</span>
                        <span className={styles.topicCount}>{topic.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </Layout>
  );
}
