import type {ReactNode, SVGProps} from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

type FeatureItem = {
  title: string;
  icon: ReactNode;
  description: ReactNode;
};

/* ---------- 简洁线性图标（stroke 风格） ---------- */

function IconBase({children, ...props}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}>
      {children}
    </svg>
  );
}

function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

function GridIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </IconBase>
  );
}

function ZapIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </IconBase>
  );
}

function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </IconBase>
  );
}

const FeatureList: FeatureItem[] = [
  {
    title: '五分钟上手',
    icon: <PlayIcon />,
    description: (
      <>
        脚手架一键生成项目骨架，内置目录规范与最佳实践，让你专注于扩展逻辑本身。
      </>
    ),
  },
  {
    title: '模块化扩展',
    icon: <GridIcon />,
    description: (
      <>
        以清单声明能力与权限，按需组合功能模块，多个扩展互不干扰、协同工作。
      </>
    ),
  },
  {
    title: '热更新调试',
    icon: <ZapIcon />,
    description: (
      <>
        保存即生效，配合控制台日志与开发者工具，改动所见即所得，排错快人一步。
      </>
    ),
  },
  {
    title: '全链路文档',
    icon: <BookIcon />,
    description: (
      <>
        从入门指南、API 参考到实战案例，覆盖扩展开发的每一个环节，随查随用。
      </>
    ),
  },
];

function Feature({title, icon, description}: FeatureItem) {
  return (
    <div className="col col--6">
      <div className={clsx(styles.card)}>
        <div className={styles.iconBox}>{icon}</div>
        <div className={styles.cardBody}>
          <Heading as="h3" className={styles.cardTitle}>
            {title}
          </Heading>
          <p className={styles.cardDesc}>{description}</p>
        </div>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className={styles.heading}>
          <span className={styles.tag}>Why VFMExt</span>
          <Heading as="h2">为什么选择 VF 扩展体系</Heading>
          <p>为扩展开发者打磨的每一处细节，都为了让交付更快、体验更好。</p>
        </div>
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
