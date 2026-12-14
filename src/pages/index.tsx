import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';
import HomepageFeatures from '@site/src/components/HomepageFeatures';

import styles from './index.module.css';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={styles.hero}>
      <div className={styles.heroPattern} aria-hidden="true" />
      <div className="container">
        <div className={styles.heroLogo}>
          <img src="/img/VFManager.png" alt={`${siteConfig.title} Logo`} />
        </div>
        <Heading as="h1" className={styles.heroTitle}>
          {siteConfig.title}
        </Heading>
        <p className={styles.heroSubtitle}>
          为 VF 文件管理器编写扩展——运行于 Rhino 1.9.3，让文件管理体验更丰富、更顺手
        </p>
        <div className={styles.heroButtons}>
          <Link className={clsx('button', styles.btnPrimary)} to="/docs/intro">
            🚀 快速开始
          </Link>
          <Link className={clsx('button', styles.btnOutline)} to="/blog">
            阅读博客
          </Link>
        </div>
      </div>
    </header>
  );
}

const QuickStartSteps = [
  {
    step: '01',
    title: '了解扩展模型',
    description: '扩展是一段运行在 Rhino 1.9.3 中的 JavaScript 程序，由 VF 管理器按需加载与调度。',
  },
  {
    step: '02',
    title: '声明并实现能力',
    description: '在 manifest.json 中声明基本信息、权限与设置项，于 src/main.js 编写逻辑，并用 ui/ 下的 JSON 描述界面。',
  },
  {
    step: '03',
    title: '加载与调试',
    description: '将扩展放入扩展目录并在 VF 管理器中启用，结合运行日志持续迭代。',
  },
];

function QuickStart() {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionTag}>Get Started</span>
          <Heading as="h2">快速开始</Heading>
          <p>三步跑通你的第一个 VF 管理器扩展。</p>
        </div>
        <div className={styles.quickStartGrid}>
          <ol className={styles.steps}>
            {QuickStartSteps.map((item) => (
              <li key={item.step} className={styles.stepItem}>
                <span className={styles.stepNumber}>{item.step}</span>
                <div>
                  <h3 className={styles.stepTitle}>{item.title}</h3>
                  <p className={styles.stepDesc}>{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className={styles.codePanel}>
            <div className={styles.codePanelHeader}>manifest.json</div>
            <CodeBlock language="json">
              {`{
  "name": "hello-vf",
  "icon": "icon.png",
  "version": "1.0.0",
  "description": "我的第一个 VF 扩展",
  "author": "VF 开发者",
  "debug": true,
  "main": "src/main.js",
  "permissions": [],
  "settings": {
    "greeting": {
      "type": "string",
      "default": "你好，VF",
      "description": "扩展启动时展示的问候语"
    }
  }
}`}
            </CodeBlock>
          </div>
        </div>
      </div>
    </section>
  );
}

function BottomCta() {
  return (
    <section className={styles.cta}>
      <div className="container">
        <Heading as="h2">准备好为文件管理体验做点什么了吗？</Heading>
        <p>从一个最小的扩展开始，跑通加载、调试到上线的完整流程。</p>
        <Link className="button button--primary button--lg" to="/docs/intro">
          立即开始 →
        </Link>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="为 VF 文件管理器开发扩展：基于 Rhino 1.9.3 运行环境，一站式掌握扩展的构建、调试与发布。">
      <HomepageHeader />
      <main>
        <QuickStart />
        <HomepageFeatures />
        <BottomCta />
      </main>
    </Layout>
  );
}
