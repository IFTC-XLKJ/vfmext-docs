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
          为 VF 管理器构建、调试与发布扩展的一站式开发文档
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
    title: '准备环境',
    description: '安装 Node.js 20 或更高版本，并准备好顺手的代码编辑器。',
  },
  {
    step: '02',
    title: '创建扩展',
    description: '使用脚手架初始化项目，自动生成目录结构与清单配置。',
  },
  {
    step: '03',
    title: '本地预览',
    description: '启动开发服务器，修改即时生效，配合日志快速定位问题。',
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
            <CodeBlock language="bash">
              {`# 创建扩展项目
npx create-vfm-ext my-extension

# 进入目录并启动开发服务器
cd my-extension
npm run dev`}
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
        <Heading as="h2">准备好构建你的第一个扩展了吗？</Heading>
        <p>跟随快速开始指南，几分钟即可跑通从创建到发布的完整流程。</p>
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
      description="VF 管理器扩展开发文档：从入门到上线，一站式掌握扩展的构建、调试与发布。">
      <HomepageHeader />
      <main>
        <QuickStart />
        <HomepageFeatures />
        <BottomCta />
      </main>
    </Layout>
  );
}
